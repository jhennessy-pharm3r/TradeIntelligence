// Verification branch only: one normal browser session; no tile archive or raw body retention.
import {chromium,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const dir='verification';
mkdirSync(dir,{recursive:true});
const provider='https://tiles.openfreemap.org',local='http://127.0.0.1:4173';
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1440,height:900}});
const requests=[],responses=[],problems=[],checks=[];
const headersPending=[];
page.on('request',request=>{
  const url=new URL(request.url());
  if(url.origin===local||url.protocol==='blob:'||url.protocol==='data:')return;
  requests.push({origin:url.origin,type:request.resourceType(),hasQuery:!!url.search});
  if(url.origin!==provider||url.search||url.hash||url.username||url.password)problems.push('Unexpected request origin or URL field');
  headersPending.push(request.allHeaders().then(h=>{if(h.referer)problems.push('Unexpected referrer');}));
});
page.on('response',r=>{if(new URL(r.url()).origin===provider)responses.push({status:r.status(),type:r.request().resourceType()});});
page.on('pageerror',e=>problems.push(e.message.slice(0,300)));
const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
const map=atlas.locator('[data-atlas-renderer="maplibre"]');
const zoom=async()=>Number(await map.getAttribute('data-atlas-zoom'));
async function capture(name){
  await expect(map).toHaveAttribute('data-atlas-ready','true',{timeout:25000});
  await expect(map).toHaveAttribute('data-atlas-tiles-ready','true',{timeout:30000});
  await expect.poll(async()=>Number(await map.getAttribute('data-atlas-visible-vector-features')),{timeout:30000}).toBeGreaterThan(0);
  await page.waitForLoadState('networkidle',{timeout:20000});
  await atlas.locator('.atlas-vector-canvas').screenshot({path:dir+'/'+name+'.png'});
  checks.push({view:name,zoom:await zoom(),viewport:page.viewportSize(),visibleVectorFeatures:Number(await map.getAttribute('data-atlas-visible-vector-features')),rows:await atlas.getByRole('table',{name:'Geography, role and source evidence'}).locator('tbody tr').count()});
}
try{
  await page.goto(local+'/#/organization?at-atlas-view=workspace&at-atlas-layer=mapped-business-address');
  await capture('01-world');
  await atlas.getByRole('button',{name:'Fit to cohort',exact:true}).click();
  await expect.poll(zoom).toBeGreaterThan(3);
  await capture('02-regional');
  await atlas.getByLabel('Atlas country selection').getByRole('button',{name:'France',exact:true}).click();
  await expect(atlas.getByRole('table',{name:'Geography, role and source evidence'}).locator('tbody tr')).toHaveCount(2);
  await atlas.getByRole('button',{name:'Locate mapped business address',exact:true}).first().click();
  await expect.poll(zoom).toBeGreaterThanOrEqual(14);
  await capture('03-city-address');
  for(let i=0;i<2;i++){const before=await zoom();await atlas.getByRole('button',{name:'Zoom in',exact:true}).click();await expect.poll(zoom).toBeGreaterThan(before);}
  await capture('04-street');
  await page.setViewportSize({width:320,height:900});
  await capture('05-mobile');
  if(!(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)))problems.push('Mobile overflow');
  await Promise.all(headersPending);
  if(!requests.length||!responses.some(x=>x.status===200))problems.push('No successful external provider response');
  if(problems.length)throw Error(problems.join('; '));
  console.log('Bounded candidate preview passed; not public release.');
}catch(e){problems.push(String(e).slice(0,500));process.exitCode=1;}
finally{
  await Promise.allSettled(headersPending);
  const receipt={scope:'candidate production preview only; no raw tile data retained',checks,providerRequestCount:requests.length,providerResponseStatusCounts:Object.fromEntries([...new Set(responses.map(r=>r.status))].map(s=>[s,responses.filter(r=>r.status===s).length])),problems};
  writeFileSync(dir+'/provider-receipt.json',JSON.stringify(receipt,null,2)+'\n');
  console.log(JSON.stringify(receipt));
  await browser.close();
}
