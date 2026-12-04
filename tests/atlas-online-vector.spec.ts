import {expect,test} from '@playwright/test';
test.use({storageState:{cookies:[],origins:[]}});
test.setTimeout(60000);
const provider='https://tiles.openfreemap.org';
const style={version:8,sources:{fixture:{type:'vector',tiles:[provider+'/test/{z}/{x}/{y}.pbf'],minzoom:0,maxzoom:5}},layers:[
  {id:'background',type:'background',paint:{'background-color':'#d6e7e9'}},
  {id:'fixture-land',type:'fill',source:'fixture','source-layer':'land',paint:{'fill-color':'#a3b9ac','fill-opacity':0.45}}
]};
// MVT v2, extent 4096, one full-tile polygon. Readiness must require visible vector geometry, not an empty source.
const tile=Buffer.from([0x1a,0x1f,0x0a,0x04,0x6c,0x61,0x6e,0x64,0x12,0x12,0x18,0x03,0x22,0x0e,0x09,0x00,0x00,0x1a,0x80,0x40,0x00,0x00,0x80,0x40,0xff,0x3f,0x00,0x0f,0x28,0x80,0x20,0x78,0x02]);
for(const width of [320,1440])test('online vector renderer with isolated fixture, filters and fallback '+width,async({page,context},info)=>{
  await page.setViewportSize({width,height:900});
  const external:string[]=[],diagnostics:string[]=[];
  page.on('console',msg=>{if(msg.type()==='error'||msg.type()==='warning')diagnostics.push(msg.text().slice(0,300));});
  page.on('pageerror',err=>diagnostics.push(err.message.slice(0,300)));
  page.on('requestfailed',req=>diagnostics.push('request failed: '+req.resourceType()+' '+(req.failure()?.errorText??'')));
  await context.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.hostname==='127.0.0.1')return r.continue();
    external.push(url.href);
    expect(url.origin).toBe(provider);expect(url.search).toBe('');expect(r.request().headers().referer).toBeUndefined();
    if(url.pathname==='/styles/positron')return r.fulfill({json:style,headers:{'access-control-allow-origin':'*'}});
    if(url.pathname.startsWith('/test/'))return r.fulfill({body:tile,contentType:'application/x-protobuf',headers:{'access-control-allow-origin':'*'}});
    return r.abort();
  });
  await page.goto('/#/organization?at-atlas-view=workspace&geo=FR&at-atlas-layer=mapped-business-address');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const table=atlas.getByRole('table',{name:'Geography, role and source evidence'});
  await expect(table.locator('tbody tr')).toHaveCount(2);
  try{await expect(atlas.locator('[data-atlas-renderer="maplibre"]')).toHaveAttribute('data-atlas-ready','true',{timeout:35000});}
  catch(error){console.log('Atlas fixture diagnostics',JSON.stringify({browser:info.project.name,externalCount:external.length,diagnostics,atlasText:(await atlas.innerText()).split('\n').filter(x=>x.includes('basemap unavailable')||x.includes('bundled geography')).slice(0,3)}));throw error;}
  await expect(atlas.locator('canvas.maplibregl-canvas')).toBeVisible();
  await expect.poll(async()=>Number(await atlas.locator('[data-atlas-renderer="maplibre"]').getAttribute('data-atlas-visible-vector-features'))).toBeGreaterThan(0);
  await expect(atlas.getByRole('link',{name:'OpenStreetMap contributors'})).toBeVisible();
  expect(external.some(x=>x.endsWith('/styles/positron'))).toBeTruthy();
  expect(external.some(x=>x.endsWith('.pbf'))).toBeTruthy();
  const map=atlas.locator('[data-atlas-renderer="maplibre"]');
  const initial=await map.getAttribute('data-atlas-zoom');
  await atlas.getByRole('button',{name:'Zoom in',exact:true}).click();
  await expect(map).not.toHaveAttribute('data-atlas-zoom',initial!);
  await atlas.screenshot({path:info.outputPath('vector-fixture-'+width+'.png')});
  await atlas.getByRole('button',{name:'Use offline map',exact:true}).click();
  await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(2);
  await expect(table.locator('tbody tr')).toHaveCount(2);
  await page.reload();
  await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(2);
});
test('failed provider automatically uses bundled geography with evidence intact',async({page,context})=>{
  await context.route(provider+'/**',r=>r.abort());
  await page.goto('/#/organization?at-atlas-view=workspace&geo=FR&at-atlas-layer=mapped-business-address');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  await expect(atlas.getByText(/Detailed basemap unavailable|Network offline/)).toBeVisible({timeout:25000});
  await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(2);
  await expect(atlas.getByRole('table',{name:'Geography, role and source evidence'}).locator('tbody tr')).toHaveCount(2);
});
test('unavailable WebGL keeps evidence table and switches to offline renderer',async({page,context})=>{
  await context.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type:string,...args:unknown[]){
      if(type.startsWith('webgl')||type==='experimental-webgl')return null;
      return Reflect.apply(original,this,[type,...args]);
    } as typeof original;
  });
  await context.route(provider+'/**',r=>r.abort());
  await page.goto('/#/organization?at-atlas-view=workspace&geo=FR&at-atlas-layer=mapped-business-address');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  await expect(atlas.getByText(/Detailed basemap unavailable|Network offline/)).toBeVisible({timeout:25000});
  await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(2);
});

for(const width of [320,1440])test('online historical reporting overlays use exact shared archive filters '+width,async({page,context},info)=>{
  await page.setViewportSize({width,height:900});
  await context.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.hostname==='127.0.0.1')return r.continue();
    expect(url.origin).toBe(provider);expect(url.search).toBe('');expect(r.request().headers().referer).toBeUndefined();
    if(url.pathname==='/styles/positron')return r.fulfill({json:style,headers:{'access-control-allow-origin':'*'}});
    if(url.pathname.startsWith('/test/'))return r.fulfill({body:tile,contentType:'application/x-protobuf',headers:{'access-control-allow-origin':'*'}});
    return r.abort();
  });
  await page.goto('/#/trade');
  const history=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
  const panel=history.getByRole('region',{name:'Reported origins and FDA jurisdiction'});
  await panel.getByRole('button',{name:'Explore reported-origin map',exact:true}).press('Enter');
  const map=panel.locator('[data-atlas-renderer="maplibre"]');
  await expect(map).toHaveAttribute('data-atlas-ready','true',{timeout:35000});
  await expect(map).toHaveAttribute('data-atlas-tiles-ready','true');
  await expect(map).toHaveAttribute('data-atlas-rendered-reporting-origins','CN,DE,FR,IE,IT,NL,SK,TW');
  await expect(map).toHaveAttribute('data-atlas-rendered-reporting-jurisdiction','US');
  await expect(panel.getByRole('status')).toContainText('13,239 selected archive occurrences across 9 reported origins · 8 international reporting connections');
  if(width===320){
    const frame=await map.boundingBox();
    expect(frame).not.toBeNull();
    expect(frame!.height/frame!.width).toBeLessThanOrEqual(.8);
    expect(frame!.height).toBeGreaterThanOrEqual(128);
  }
  await map.screenshot({path:info.outputPath('historical-reporting-online-'+width+'.png')});
  await panel.getByRole('button',{name:/France · Reported origin/}).press('Enter');
  await expect(history.getByLabel('Reported origin',{exact:true})).toHaveValue('FR');
  await expect(map).toHaveAttribute('data-atlas-rendered-reporting-origins','FR');
  await expect(map).toHaveAttribute('data-atlas-rendered-reporting-jurisdiction','US');
  await history.getByLabel('Reported origin',{exact:true}).selectOption('US');
  await expect(panel.getByRole('status')).toContainText('0 international reporting connections');
  await expect(map).toHaveAttribute('data-atlas-rendered-reporting-origins','');
  await expect(map).toHaveAttribute('data-atlas-rendered-reporting-jurisdiction','US');
  await map.screenshot({path:info.outputPath('historical-reporting-online-domestic-'+width+'.png')});
  await panel.getByRole('button',{name:'Clear reported-origin filter',exact:true}).press('Enter');
  await expect(map).toHaveAttribute('data-atlas-rendered-reporting-origins','CN,DE,FR,IE,IT,NL,SK,TW');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
