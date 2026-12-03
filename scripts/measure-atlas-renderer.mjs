import {chromium} from 'playwright';

// Compare two gzip-enabled, loopback-only production fixtures. These timings are
// local sensitivity measurements, not hosted backend/provider or field data.
const [base,split,repeats='4']=process.argv.slice(2);
function target(value){
 const u=new URL(value);
 if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||!u.port||u.username||u.password||u.search||u.hash||u.pathname!=='/')
  throw Error('Expected a loopback production preview root with an explicit port');
 return u;
}
const sites=[target(base),target(split)],count=Number(repeats);
if(!Number.isSafeInteger(count)||count<1||count>12||sites[0].origin===sites[1].origin)throw Error('Expected 1–12 rounds and two previews');
const provider='https://tiles.openfreemap.org';
const style={version:8,sources:{fixture:{type:'vector',tiles:[provider+'/test/{z}/{x}/{y}.pbf'],minzoom:0,maxzoom:5}},layers:[
  {id:'background',type:'background',paint:{'background-color':'#d6e7e9'}},
  {id:'fixture-land',type:'fill',source:'fixture','source-layer':'land',paint:{'fill-color':'#a3b9ac','fill-opacity':0.45}}
]};
const tile=Buffer.from([0x1a,0x1f,0x0a,0x04,0x6c,0x61,0x6e,0x64,0x12,0x12,0x18,0x03,0x22,0x0e,0x09,0x00,0x00,0x1a,0x80,0x40,0x00,0x00,0x80,0x40,0xff,0x3f,0x00,0x0f,0x28,0x80,0x20,0x78,0x02]);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[];
try{
 for(let round=0;round<count;round++)for(const variant of (round%2?[1,0]:[0,1]))for(const width of [320,1440])for(const route of ['overview','evidence','vector-fixture']){
  const site=sites[variant],online=route==='vector-fixture';
  const ctx=await browser.newContext({viewport:{width,height:900}, serviceWorkers:'block'});
  try{
   const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p);
   const unexpected=new Set(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await ctx.routeWebSocket('**/*',socket=>{unexpected.add('WebSocket');socket.close();});
   await ctx.route('**/*',r=>{
    const u=new URL(r.request().url());if(u.origin===site.origin)return r.continue();
    if(online&&u.origin===provider&&u.pathname==='/styles/positron')return r.fulfill({json:style,headers:{'access-control-allow-origin':'*'}});
    if(online&&u.origin===provider&&u.pathname.startsWith('/test/'))return r.fulfill({body:tile,contentType:'application/x-protobuf',headers:{'access-control-allow-origin':'*'}});
    unexpected.add(u.origin);return r.abort();
   });
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await cdp.send('Network.enable');
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:10_000_000/8,uploadThroughput:5_000_000/8});
   await p.addInitScript(online=>{
    if(!online)localStorage.setItem('pharm3r-atlas-mode','offline');
    window.__benchLcp=0;window.__benchReady=0;
    new PerformanceObserver(entries=>entries.getEntries().forEach(e=>window.__benchLcp=e.startTime)).observe({type:'largest-contentful-paint',buffered:true});
    if(online){
      const m=new MutationObserver(()=>{if(document.querySelector('[data-atlas-renderer="maplibre"][data-atlas-ready="true"]')){window.__benchReady=performance.now();m.disconnect();}});
      m.observe(document,{subtree:true,attributes:true,childList:true});
    }
   },online);
   const hash=online?'#/organization?geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace':'#/'+route;
   await p.goto(new URL(hash,site).href);
   await p.locator('main h1').waitFor();
   await p.waitForFunction(online=>window.__benchLcp>0&&(!online||window.__benchReady>0),online);
   if(route==='overview')await p.locator('.atlas-map.leaflet-container').waitFor();
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const row=await p.evaluate(()=>({
     lcpMs:window.__benchLcp,vectorReadyMs:window.__benchReady||null,
     encodedJsBytes:performance.getEntriesByType('resource').filter(e=>new URL(e.name).pathname.endsWith('.js')).reduce((n,e)=>n+e.encodedBodySize,0),
     visibleVectorFeatures:Number(document.querySelector('[data-atlas-renderer=maplibre]')?.getAttribute('data-atlas-visible-vector-features')??0),
     documentWidth:document.documentElement.scrollWidth
   }));
   if(!row.encodedJsBytes||online&&row.visibleVectorFeatures<=0||row.documentWidth>width||unexpected.size||errors.length)throw Error(JSON.stringify({row,errors,hosts:[...unexpected]}));
   results.push({round,variant,width,route,...row});
  }finally{await ctx.close();}
 }
 console.log(JSON.stringify({browser:browser.version(),network:{cpu:4,roundTripMs:80,downMbps:10,upMbps:5},results},null,2));
}finally{await browser.close();}
