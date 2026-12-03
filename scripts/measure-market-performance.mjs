import {gzipSync} from 'node:zlib';
import {chromium} from 'playwright';

// Run against a production preview, not the Vite development server. Use the
// same browser, machine, throttling and sample count for each compared build.
const base=new URL(process.argv[2]??'http://127.0.0.1:4173/');
const count=Number(process.argv[3]??12);
if(!Number.isSafeInteger(count)||count<1||count>100)throw Error('Expected 1–100 samples');
const quantile=(samples,q)=>Math.round([...samples].sort((a,b)=>a-b)[Math.ceil(samples.length*q)-1]*10)/10;
const {assets}=await fetch(new URL('build-manifest.json',base)).then(r=>{if(!r.ok)throw Error('Missing manifest');return r.json();});
const js=await Promise.all(Object.keys(assets).filter(p=>p.endsWith('.js')).map(async p=>gzipSync(Buffer.from(await fetch(new URL(p,base)).then(r=>{if(!r.ok)throw Error('Missing JS asset');return r.arrayBuffer();}))).length));
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:undefined);
const cold=[],filters=[];
try {
  for(let i=0;i<count;i++){
    const ctx=await browser.newContext({viewport:{width:1440,height:900}});
    try {
      const page=await ctx.newPage();
      const cdp=await ctx.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:10_000_000/8,uploadThroughput:5_000_000/8});
      await page.addInitScript(()=>{
        localStorage.setItem('pharm3r-atlas-mode','offline');
        globalThis.benchLcp=0;
        new PerformanceObserver(list=>{for(const entry of list.getEntries())globalThis.benchLcp=entry.startTime;}).observe({type:'largest-contentful-paint',buffered:true});
      });
      await page.goto(new URL('#/overview',base).href);
      await page.locator('#dashboard-heading').waitFor();
      await page.waitForFunction(()=>globalThis.benchLcp>0);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      cold.push(await page.evaluate(()=>globalThis.benchLcp));
      await page.goto(new URL('#/market?view=records',base).href);
      const metrics=page.locator('.market-kpis');
      await metrics.getByText('291,602',{exact:true}).waitFor();
      for(const [origin,total] of [['IN','57,765'],['','291,602']]){
        const elapsed=await page.evaluate(({origin,total})=>new Promise((resolve,reject)=>{
          const select=document.querySelector('select[aria-label="Reported origin"]');
          const node=document.querySelector('.market-kpis');
          const start=performance.now();
          const timer=setTimeout(()=>{observer.disconnect();reject(Error('Filtered total not rendered'));},8000);
          const observer=new MutationObserver(()=>{
            if(![...node.querySelectorAll('strong')].some(el=>el.textContent===total))return;
            clearTimeout(timer);observer.disconnect();requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(performance.now()-start)));
          });
          observer.observe(node,{childList:true,subtree:true,characterData:true});
          select.value=origin;select.dispatchEvent(new Event('change',{bubbles:true}));
        }),{origin,total});
        filters.push(elapsed);
      }
    } finally {await ctx.close();}
  }
  console.log(JSON.stringify({browser:browser.version(),node:process.version,conditions:{viewport:'1440x900',cpuSlowdown:4,latencyMs:80,downMbps:10,upMbps:5,atlas:'offline'},gzipJsBytes:js.reduce((a,b)=>a+b,0),coldOverviewObservedLcp:{n:cold.length,p75Ms:quantile(cold,.75),samplesMs:cold.map(Math.round)},warmRecordsOriginToRenderedTotal:{n:filters.length,p50Ms:quantile(filters,.5),p95Ms:quantile(filters,.95),samplesMs:filters.map(Math.round)}},null,2));
}finally{await browser.close();}
