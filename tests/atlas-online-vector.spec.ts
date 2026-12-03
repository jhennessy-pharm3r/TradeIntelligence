import {expect,test} from '@playwright/test';
test.use({storageState:{cookies:[],origins:[]}});
test.setTimeout(60000);
const provider='https://tiles.openfreemap.org';
const style={version:8,sources:{fixture:{type:'vector',tiles:[provider+'/test/{z}/{x}/{y}.pbf'],minzoom:0,maxzoom:5}},layers:[
  {id:'background',type:'background',paint:{'background-color':'#d6e7e9'}},
  {id:'fixture-lines',type:'line',source:'fixture','source-layer':'roads',paint:{'line-color':'#567c84','line-width':2}}
]};
// Valid minimal vector-tile protobuf with one empty layer (version 2, name roads, extent 4096).
const tile=Buffer.from([0x1a,0x0c,0x0a,0x05,0x72,0x6f,0x61,0x64,0x73,0x28,0x80,0x20,0x78,0x02]);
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
