import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {gzipSync} from 'node:zlib';

// Run against a local production package, not the Vite development server.
// Compare the same browser, machine, sample count, throttling and cutoff.
const viewport={width:1440,height:900};
const quantile=(samples,q)=>Math.round([...samples].sort((a,b)=>a-b)[Math.ceil(samples.length*q)-1]*10)/10;
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const kind=path=>path.endsWith('.js')?'js':path.endsWith('.css')?'css':null;
const safeAsset=/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+$/;

export function benchmarkBase(input){
  const base=new URL(input);
  if(!['http:','https:'].includes(base.protocol)||!['127.0.0.1','localhost','[::1]'].includes(base.hostname)||
    base.username||base.password||base.search||base.hash)throw Error('Expected a local production package URL');
  if(!base.pathname.endsWith('/'))base.pathname+='/';
  return base;
}

const inPackage=(url,base)=>url.origin===base.origin&&url.pathname.startsWith(base.pathname);
export function requestedAssetPath(input,base,inventory){
  const url=new URL(input);
  if(!inPackage(url,base))return null;
  const path=url.pathname.slice(base.pathname.length);
  return inventory.has(path)?path:null;
}

export async function loadAssetInventory(base){
  const read=async path=>{
    const response=await fetch(new URL(path,base),{redirect:'error'});
    if(!response.ok)throw Error('Missing package file '+path);
    return Buffer.from(await response.arrayBuffer());
  };
  const receipt=await read('build-manifest.json');
  const {algorithm,assets,assetProfile,releaseId}=JSON.parse(receipt.toString('utf8'));
  if(algorithm!=='sha256'||!releaseId||!assets||Array.isArray(assets))throw Error('Malformed package manifest');
  const all={assetCount:0,rawBytes:0};
  const resources=[];
  for(const [path,entry] of Object.entries(assets)){
    if(!safeAsset.test(path)||path.split('/').some(part=>part==='.'||part==='..')||
      !Number.isSafeInteger(entry?.bytes)||entry.bytes<1||!/^[a-f0-9]{64}$/.test(entry.sha256))
      throw Error('Malformed package manifest entry '+path);
    all.assetCount++;all.rawBytes+=entry.bytes;
    const type=kind(path);
    if(type)resources.push([path,entry,type]);
  }
  const inventory=new Map(await Promise.all(resources.map(async ([path,entry,type])=>{
    const bytes=await read(path);
    if(bytes.length!==entry.bytes||sha256(bytes)!==entry.sha256)throw Error('Package asset does not match the manifest: '+path);
    return [path,{type,rawBytes:bytes.length,gzipEstimateBytes:gzipSync(bytes).length}];
  })));
  if(!resources.some(([, ,type])=>type==='js'))throw Error('Manifest has no JavaScript assets');
  return {identity:{releaseId,assetProfile:assetProfile??null,manifestSha256:sha256(receipt)},inventory,
    packaged:{allManifestAssets:all,...measureAssets(inventory.keys(),inventory)}};
}

function measureAssets(paths,inventory){
  const category=()=>({assetCount:0,rawBytes:0,gzipEstimateBytes:0,paths:[]});
  const totals={js:category(),css:category()};
  for(const path of [...new Set(paths)].sort()){
    const asset=inventory.get(path);
    if(!asset)throw Error('Requested asset missing from the package inventory: '+path);
    const group=totals[asset.type];
    group.assetCount++;group.rawBytes+=asset.rawBytes;group.gzipEstimateBytes+=asset.gzipEstimateBytes;group.paths.push(path);
  }
  return totals;
}

export function summarizeRequestSets(samples,inventory){
  const groups=new Map();
  for(const sample of samples){
    const paths=[...new Set(sample)].sort();
    if(!paths.some(path=>inventory.get(path)?.type==='js'))throw Error('Cold sample requested no manifest-listed JavaScript');
    const key=JSON.stringify(paths);
    const group=groups.get(key)??{sampleCount:0,...measureAssets(paths,inventory)};
    group.sampleCount++;groups.set(key,group);
  }
  return {sampleCount:samples.length,sets:[...groups.values()]};
}

const nextPaint=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));

async function withColdPage(browser,base,inventory,read){
  const context=await browser.newContext({viewport,serviceWorkers:'block'});
  try{
    // Restrict the lab to the packaged routes and their local assets. As a
    // result, browser routing also disables its HTTP cache for this lab.
    let excluded=0;
    await context.route('**/*',route=>{
      if(inPackage(new URL(route.request().url()),base))return route.continue();
      excluded++;
      return route.abort();
    });
    const page=await context.newPage();
    const requests=new Set();
    page.on('request',request=>{
      const path=requestedAssetPath(request.url(),base,inventory);
      if(path)requests.add(path);
    });
    const cdp=await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:10_000_000/8,uploadThroughput:5_000_000/8});
    await page.addInitScript(()=>localStorage.setItem('pharm3r-atlas-mode','offline'));
    await read(page,()=>[...requests]);
    if(excluded)throw Error(`Unexpected request outside the benchmark package (${excluded} blocked)`);
  }finally{await context.close();}
}

async function warmRecordsFilter(page,origin,total){
  return page.evaluate(({origin,total})=>new Promise((resolve,reject)=>{
    const select=document.querySelector('select[aria-label="Reported origin"]');
    const kpis=document.querySelector('.market-kpis');
    const start=performance.now();
    const timer=setTimeout(()=>{observer.disconnect();reject(Error('Filtered total not rendered'));},8000);
    const observer=new MutationObserver(()=>{
      if(![...kpis.querySelectorAll('strong')].some(el=>el.textContent===total))return;
      clearTimeout(timer);observer.disconnect();requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(performance.now()-start)));
    });
    observer.observe(kpis,{childList:true,subtree:true,characterData:true});
    select.value=origin;select.dispatchEvent(new Event('change',{bubbles:true}));
  }),{origin,total});
}

async function main(input,count){
  const base=benchmarkBase(input);
  if(!Number.isSafeInteger(count)||count<1||count>100)throw Error('Expected 1–100 samples per route');
  const {identity,inventory,packaged}=await loadAssetInventory(base);
  const {chromium}=await import('playwright');
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:undefined);
  const lcp=[],filters=[],overview=[],records=[];
  const recordsUrl=new URL('#/market?view=records',base).href;
  const ready=page=>page.locator('.market-kpis').getByText('291,602',{exact:true}).waitFor();
  try{
    for(let i=0;i<count;i++){
      await withColdPage(browser,base,inventory,async(page,requested)=>{
        await page.addInitScript(()=>{
          globalThis.benchLcp=0;
          new PerformanceObserver(list=>{
            for(const entry of list.getEntries())globalThis.benchLcp=entry.startTime;
          }).observe({type:'largest-contentful-paint',buffered:true});
        });
        await page.goto(new URL('#/overview',base).href);
        await page.locator('#dashboard-heading').waitFor();
        await page.waitForFunction(()=>globalThis.benchLcp>0);
        await nextPaint(page);
        overview.push(requested());
        lcp.push(await page.evaluate(()=>globalThis.benchLcp));
        // Preserve the preceding overview → Records sequence for warm filters.
        await page.goto(recordsUrl);
        await ready(page);
        for(const [origin,total] of [['IN','57,765'],['','291,602']])filters.push(await warmRecordsFilter(page,origin,total));
      });
      await withColdPage(browser,base,inventory,async(page,requested)=>{
        await page.goto(recordsUrl);
        await ready(page);
        await nextPaint(page);
        records.push(requested());
      });
    }
    console.log(JSON.stringify({
      browser:browser.version(),node:process.version,conditions:{viewport:'1440x900',cpuSlowdown:4,latencyMs:80,downMbps:10,upMbps:5,atlas:'offline',httpCache:'disabled',network:'local package only'},
      build:identity,
      byteMethod:'All manifest assets excludes the manifest itself. JS and CSS sizes use verified package bytes and Node gzip estimates, not actual transfer sizes.',
      packaged,
      gzipJsBytes:packaged.js.gzipEstimateBytes,
      gzipJsBytesMeaning:'Legacy alias: estimated gzip size of all packaged JS, including chunks not requested on the measured routes.',
      coldNavigationRequested:{
        definition:'Unique manifest JS and CSS requested per fresh browser context through route readiness plus two animation frames. Route-ready is the rendered overview and first observed LCP entry, or the Records total. Later requests and data files are not counted here.',
        overview:summarizeRequestSets(overview,inventory),
        marketRecords:summarizeRequestSets(records,inventory),
      },
      coldOverviewObservedLcp:{n:lcp.length,p75Ms:quantile(lcp,.75),samplesMs:lcp.map(Math.round)},
      warmRecordsOriginToRenderedTotal:{n:filters.length,p50Ms:quantile(filters,.5),p95Ms:quantile(filters,.95),samplesMs:filters.map(Math.round)},
    },null,2));
  }finally{await browser.close();}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await main(process.argv[2]??'http://127.0.0.1:4173/',Number(process.argv[3]??12));
