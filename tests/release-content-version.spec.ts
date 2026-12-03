import {assertAssetInventory} from '../scripts/asset-profiles.mjs';
import {expect,test,type Page} from '@playwright/test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';

const releaseBytes=readFileSync('dist/data/release.json');
const release=JSON.parse(releaseBytes.toString('utf8'));
const manifest=JSON.parse(readFileSync('dist/build-manifest.json','utf8'));
const {entryJs,entryCss,vectorJs,vectorCss}=assertAssetInventory(Object.keys(manifest.assets),manifest.assetProfile);
const scriptsAndStyles=new Set([entryJs,entryCss,vectorJs,vectorCss].filter(Boolean));
const digest=createHash('sha256').update(releaseBytes).digest('hex');
const version='?v='+digest;
const stale={schemaVersion:'0.3',releaseId:'integrated-2026-12-01-142fb2ff0651',
  receipt:{published:11,sourceRecords:10}};

async function withProductionPackage(base:string,retry:boolean,run:(origin:string,requests:string[])=>Promise<void>){
  const requests:string[]=[];
  let versioned=0;
  const server=createServer((request,response)=>{
    const url=new URL(request.url??'/', 'http://127.0.0.1');
    const path=url.pathname.startsWith(base)?url.pathname.slice(base.length):null;
    if(path==='data/release.json'){
      requests.push(url.pathname+url.search);
      response.setHeader('Content-Type','application/json');
      if(!url.search){
        response.setHeader('Cache-Control','public, max-age=86400');
        response.end(JSON.stringify(stale));
      }else if(url.search!==version){
        response.writeHead(400).end();
      }else if(++versioned===1&&retry){
        response.writeHead(503,{'Cache-Control':'no-store'}).end();
      }else{
        response.end(releaseBytes);
      }
    }else if(path===''||(path&&scriptsAndStyles.has(path))){
      const entry=path||'index.html';
      response.setHeader('Content-Type',entry.endsWith('.js')?'text/javascript':entry.endsWith('.css')?'text/css':'text/html');
      response.end(readFileSync('dist/'+entry));
    }else{
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve,reject)=>{
    server.once('error',reject);
    server.listen(0,'127.0.0.1',resolve);
  });
  try{
    const address=server.address();
    if(!address||typeof address==='string')throw Error('No loopback address');
    await run('http://127.0.0.1:'+address.port,requests);
  }finally{
    await new Promise<void>((resolve,reject)=>{
      server.close(error=>error?reject(error):resolve());
      server.closeAllConnections();
    });
  }
}

async function expectMainRelease(page:Page){
  const metrics=page.getByRole('region',{name:'Evidence at a glance'});
  await expect(metrics.getByRole('link',{name:/Documented findings/})).toContainText(String(release.claims.length));
  await expect(metrics.getByRole('link',{name:/Public source records/})).toContainText(String(release.sources.length));
  await expect(page.getByRole('alert')).toHaveCount(0);
}

for(const [base,width] of [['/',1440],['/TradeIntelligence/',320]] as const){
  test(`production shell at ${base} requests only the package-derived data version even if bare JSON is stale`,async({page})=>{
    await page.setViewportSize({width,height:900});
    expect(manifest.releaseId).toBe(release.releaseId);
    expect(manifest.assets['data/release.json'].sha256).toBe(digest);
    await withProductionPackage(base,false,async(origin,requests)=>{
      const bare=base+'data/release.json';
      const staleResponse=await page.request.get(origin+bare);
      expect(await staleResponse.json()).toEqual(stale);
      await page.goto(origin+base+'#/overview');
      await expectMainRelease(page);
      expect(requests).toEqual([bare,bare+version]);
    });
  });
}

test('failed versioned request shows no data and Retry requests the same version without a bare fallback',async({page})=>{
  const base='/TradeIntelligence/';
  await withProductionPackage(base,true,async(origin,requests)=>{
    await page.goto(origin+base+'#/overview');
    await expect(page.getByRole('alert')).toContainText('The evidence release could not be loaded.');
    await expect(page.getByRole('region',{name:'Evidence at a glance'})).toHaveCount(0);
    await page.getByRole('button',{name:'Try again'}).press('Enter');
    await expectMainRelease(page);
    expect(requests).toEqual([base+'data/release.json'+version,base+'data/release.json'+version]);
  });
});

test('nested Pages shell resolves the declared online chunk pair under its own base and never falls back to bare data',async({page,context})=>{
  test.skip(!vectorJs||!vectorCss,'Legacy package has no deferred online Atlas pair');
  const base='/TradeIntelligence/';
  // Exercise the real subpath resolver without contacting the basemap provider.
  await context.route('https://tiles.openfreemap.org/**',route=>route.abort());
  await withProductionPackage(base,false,async(origin,requests)=>{
    const received:string[]=[];
    page.on('response',response=>{
      const url=new URL(response.url());
      if(url.origin===origin&&url.pathname.includes('/assets/'))received.push(`${response.status()} ${url.pathname}${url.search}`);
    });
    await page.goto(origin+base+'#/organization?geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace');
    const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
    await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(2);
    await expect(atlas.getByRole('table',{name:'Geography, role and source evidence'}).locator('tbody tr')).toHaveCount(2);
    expect(received.sort()).toEqual([entryJs,entryCss,vectorJs,vectorCss].map(path=>'200 '+base+path).sort());
    expect(requests).toEqual([base+'data/release.json'+version]);
  });
});
