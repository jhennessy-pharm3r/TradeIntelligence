import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

// Scroll may trigger a resize, map motion or local-overlay loads after a
// previous idle. Wait on the final geometry, then return the same state that
// passed the check rather than reading separate attributes afterwards.
export async function settledAtlasWitness(page,minZoom=0,{timeout=35_000}={}){
  const map=page.locator('[data-atlas-renderer="maplibre"]');
  const deadline=Date.now()+timeout;
  const left=()=>Math.max(1,deadline-Date.now());
  await map.waitFor({state:'visible',timeout:left()});
  await map.scrollIntoViewIfNeeded({timeout:left()});
  const sample=await map.evaluate((node,{minZoom,budget})=>new Promise(resolve=>{
    const stabilityMs=80;
    let candidate='', since=0, frame=0;
    const finish=value=>{clearTimeout(timer);cancelAnimationFrame(frame);resolve(value);};
    const timer=setTimeout(()=>finish(null),budget);
    const poll=()=>{
      const {atlasReady,atlasTilesReady:tilesReady,atlasVisibleVectorFeatures:visibleVectorFeatures,atlasZoom:zoom}=node.dataset;
      const rect=node.getBoundingClientRect();
      const canvas=node.querySelector('canvas.maplibregl-canvas');
      const qualified=node.isConnected&&rect.width>0&&rect.height>0&&rect.right>0&&rect.bottom>0&&
        rect.top<innerHeight&&rect.left<innerWidth&&atlasReady==='true'&&tilesReady==='true'&&
        visibleVectorFeatures!=null&&Number(visibleVectorFeatures)>0&&zoom!=null&&Number(zoom)>=minZoom;
      if(qualified){
        const key=JSON.stringify([innerWidth,innerHeight,rect.x,rect.y,rect.width,rect.height,
          canvas?.width,canvas?.height,zoom,visibleVectorFeatures]);
        const now=performance.now();
        if(key!==candidate){candidate=key;since=now;}
        else if(now-since>=stabilityMs){finish({zoom,visibleVectorFeatures,tilesReady});return;}
      }else candidate='';
      frame=requestAnimationFrame(poll);
    };
    frame=requestAnimationFrame(poll);
  }),{minZoom,budget:left()},{timeout:left()});
  if(!sample)throw Error('Atlas tiles and visible vectors did not settle at the final viewport (minimum zoom '+minZoom+').');
  return sample;
}

async function runSmoke(){
  // One ordinary browser session, no tile scraping or prefetch. The working
  // directory is the exact built runtime; this script lives in the release checkout.
  const require=createRequire(resolve('package.json'));
  const {chromium}=require('playwright');
  const live='https://jhennessy-pharm3r.github.io/TradeIntelligence/';
  const base=process.argv[2]??'http://127.0.0.1:4173/';
  if(base!==live&&base!=='http://127.0.0.1:4173/')throw Error('Unapproved smoke origin');
  const provider='https://tiles.openfreemap.org';
  const output=resolve(process.argv[3]??'atlas-public-smoke');
  mkdirSync(output,{recursive:true});
  let server,browser;
  const evidence={base,views:[],unexpectedRequests:[],providerRequests:0};
  try{
    if(base!==live){
      server=spawn(process.execPath,[resolve('node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'});
      let available=false;
      for(let i=0;i<60;i++){
        try{available=(await fetch(base)).ok;if(available)break;}catch{}
        await new Promise(r=>setTimeout(r,500));
      }
      assert(available,'Production preview did not start');
    }
    browser=await chromium.launch({headless:true});
    const context=await browser.newContext({viewport:{width:1440,height:900}});
    const page=await context.newPage();
    const home=new URL(base).origin;
    context.on('request',r=>{
      const url=new URL(r.url());
      if(url.origin===provider){
        evidence.providerRequests++;
        if(url.search||url.hash||r.headers().referer)evidence.unexpectedRequests.push('Unexpected map request metadata');
      }else if(url.origin!==home&&!['blob:','data:'].includes(url.protocol))evidence.unexpectedRequests.push(url.origin);
    });
    const capture=async(label,minZoom=0)=>{
      const record={label,...await settledAtlasWitness(page,minZoom)};
      evidence.views.push(record);
      await page.screenshot({path:resolve(output,label+'.png')});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Horizontal overflow: '+label);
      console.log(JSON.stringify(record));
    };
    await page.goto(base+'#/overview?at-atlas-view=workspace',{waitUntil:'domcontentloaded'});
    await capture('global');
    await page.goto(base+'#/organization?at-atlas-view=workspace&geo=FR&at-atlas-layer=mapped-business-address',{waitUntil:'domcontentloaded'});
    const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
    await atlas.getByRole('table',{name:'Geography, role and source evidence'}).waitFor();
    await page.waitForFunction(()=>document.querySelectorAll('.geographic-atlas .atlas-table tbody tr').length===2,null,{timeout:15000});
    const addressTable=atlas.getByRole('table',{name:'Geography, role and source evidence'});
    assert.equal(await addressTable.locator('tbody tr').count(),2,'Expected two separately sourced French civic addresses');
    await capture('france-region',5);
    await atlas.getByRole('button',{name:'Locate mapped business address',exact:true}).first().click();
    await capture('france-street',13.9);
    await page.setViewportSize({width:390,height:844});
    await capture('mobile-street',13.9);
    // New commercial market assets are optional for earlier pinned releases.
    const manifest=await (await fetch(base+'build-manifest.json')).json();
    if(manifest.assets['data/market-index.json']){
      await page.setViewportSize({width:1440,height:900});
      await page.goto(base+'#/market',{waitUntil:'domcontentloaded'});
      const metrics=page.getByRole('region',{name:'Market cohort metrics'});
      await metrics.getByText('291,602',{exact:true}).waitFor({timeout:30000});
      await metrics.getByText('19,029',{exact:true}).waitFor();
      await capture('market-global');
      await page.getByRole('combobox',{name:'Reported origin',exact:true}).selectOption('IN');
      await metrics.getByText('57,765',{exact:true}).waitFor();
      await page.getByRole('link',{name:'Manufacturers',exact:true}).click();
      await page.locator('.market-table-scroll tbody a').first().click();
      await page.locator('.market-chips button').first().waitFor();
      await page.screenshot({path:resolve(output,'market-manufacturer.png')});
      await page.setViewportSize({width:390,height:844});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Market profile mobile overflow');
      await page.screenshot({path:resolve(output,'market-manufacturer-mobile.png')});
      evidence.market={tier:'reviewed-upstream',cohort:291602,india:57765,manufacturerDrillThrough:true};
    }
    if(manifest.assetProfile==='market-free-online-atlas-v1'){
      const retired=['market-index.json','market-2026-08.json','market-2026-09.json','market-2026-10.json','market-ndc-index.json'];
      const responses=[];
      for(const name of retired){
        assert(!Object.hasOwn(manifest.assets,'data/'+name),'Retired asset in manifest: '+name);
        const response=await fetch(base+'data/'+name,{headers:{accept:'application/json'},redirect:'manual',cache:'no-store'});
        assert([404,410].includes(response.status),'Retired asset still accessible: '+name+' HTTP '+response.status);
        responses.push({name,status:response.status});
        await response.body?.cancel();
      }
      for(const width of [1440,390]){
        await page.setViewportSize({width,height:900});
        await page.goto(base+'#/market?view=registry&origin=IN&fei=3009530424',{waitUntil:'domcontentloaded'});
        await page.getByRole('heading',{name:'Market view retired',level:1}).waitFor();
        assert.equal(await page.locator('main').getByRole('search').count(),0);
        assert.equal(await page.getByRole('navigation',{name:'Market workspaces'}).count(),0);
        assert.equal(await page.locator('main a[href="#/products"]').count(),1);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Retired market overflow');
        await page.screenshot({path:resolve(output,'retired-market-'+width+'.png')});
      }
      evidence.retiredMarket={assets:responses,desktop:true,mobile:true};
    }
    assert(evidence.providerRequests>0,'No real provider requests');
    assert.deepEqual(evidence.unexpectedRequests,[],'Unexpected map network requests');
    await context.close();
  } finally {
    writeFileSync(resolve(output,'receipt.json'),JSON.stringify(evidence,null,2)+'\n');
    await browser?.close();
    server?.kill();
  }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await runSmoke();
