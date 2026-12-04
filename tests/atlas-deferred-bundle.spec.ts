import {expect,test,type BrowserContext,type Page,type Route} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {assertAssetInventory,MARKET_FREE_PROFILE} from '../scripts/asset-profiles.mjs';

test.use({storageState:{cookies:[],origins:[]}});
const manifest=JSON.parse(readFileSync('dist/build-manifest.json','utf8'));
const {entryJs,entryCss,vectorJs,vectorCss}=assertAssetInventory(Object.keys(manifest.assets),manifest.assetProfile);
const shellAssets=[entryJs,entryCss].map(path=>'/'+path).sort();
const onlineAssets=[vectorJs,vectorCss].map(path=>'/'+path).sort();
const atlasRoute='/#/organization?geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace';
const provider='https://tiles.openfreemap.org';
const style={version:8,sources:{fixture:{type:'vector',tiles:[provider+'/test/{z}/{x}/{y}.pbf'],minzoom:0,maxzoom:5}},layers:[
  {id:'background',type:'background',paint:{'background-color':'#d6e7e9'}},
  {id:'fixture-land',type:'fill',source:'fixture','source-layer':'land',paint:{'fill-color':'#a3b9ac','fill-opacity':0.45}}
]};
// MVT v2 fixture: one full-tile land polygon, not a real source observation.
const tile=Buffer.from([0x1a,0x1f,0x0a,0x04,0x6c,0x61,0x6e,0x64,0x12,0x12,0x18,0x03,0x22,0x0e,0x09,0x00,0x00,0x1a,0x80,0x40,0x00,0x00,0x80,0x40,0xff,0x3f,0x00,0x0f,0x28,0x80,0x20,0x78,0x02]);
const optOut=async(context:BrowserContext)=>await context.addInitScript(()=>localStorage.setItem('pharm3r-atlas-mode','offline'));

async function observe(context:BrowserContext,baseURL:string,decide?:(route:Route,path:string)=>Promise<void>|undefined,fixture=false){
  const sameOrigin=new URL(baseURL).origin;
  const assets:string[]=[],outside:string[]=[];
  await context.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    if(url.origin!==sameOrigin){
      outside.push(url.href);
      if(fixture){
        expect(url.origin).toBe(provider);
        expect(url.search).toBe('');
        expect((await request.allHeaders()).referer).toBeUndefined();
        const headers={'access-control-allow-origin':'*'};
        if(url.pathname==='/styles/positron')return route.fulfill({json:style,headers});
        if(/^\/test\/\d+\/\d+\/\d+\.pbf$/.test(url.pathname))return route.fulfill({body:tile,contentType:'application/x-protobuf',headers});
      }
      return route.abort();
    }
    if(url.pathname.startsWith('/assets/'))assets.push(url.pathname+url.search);
    return decide?.(route,url.pathname)??route.continue();
  });
  return {assets,outside};
}

const atlasAt=(page:Page)=>page.getByRole('region',{name:'Global evidence atlas',exact:true});
const detailedAt=(page:Page)=>atlasAt(page).locator('[data-atlas-renderer="maplibre"]');
const expectBundled=async(page:Page)=>{
  await expect(atlasAt(page).locator('path[data-atlas-address]')).toHaveCount(2);
  await expect(detailedAt(page)).toHaveCount(0);
};
async function expectFrenchEvidence(page:Page){
  await expect(page).toHaveURL(atlasRoute);
  const table=atlasAt(page).getByRole('table',{name:'Geography, role and source evidence'});
  await expect(table.locator('tbody tr')).toHaveCount(2);
  const records=[
    {id:'fr-sirene-30515140900136',name:'3 Allée Thérésa, Asnières-sur-Seine',date:'2024-07-01',locator:'logical row 13010',hash:'#/organization?q=30515140900136&country=FR&at-atlas-sirene=30515140900136'},
    {id:'fda-facility-3001573851',name:'125 Avenue Louis Roche, Gennevilliers',date:'2024-06-18',locator:'logical row 115696',hash:'#/organization?country=US&record=fda-facility-3001573851&geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace'},
  ] as const;
  for(const record of records){
    const target={name:'Read atlas evidence for '+record.id,exact:true};
    const row=table.getByRole('row').filter({has:page.getByRole('link',target)});
    const link=row.getByRole('link',target);
    await expect(row).toContainText(record.name);
    await expect(row).toContainText('Mapped business address · not an operating site');
    await expect(link).toHaveAttribute('href',new URL(record.hash,page.url()).href);
    const details=row.getByText('Source and scope',{exact:true});
    if(await details.evaluate(node=>!(node.parentElement as HTMLDetailsElement).open))await details.press('Enter');
    await expect(row.locator('time')).toHaveText(record.date);
    await expect(row.locator('time')).toHaveAttribute('datetime',record.date);
    await expect(row.getByText(new RegExp(record.locator))).toBeVisible();
  }
}

const pageErrors=new WeakMap<Page,string[]>();
test.beforeEach(({page})=>{
  expect(manifest.assetProfile).toBe(MARKET_FREE_PROFILE);
  const errors:string[]=[];
  pageErrors.set(page,errors);
  page.on('pageerror',error=>errors.push(error.message));
});
test.afterEach(({page})=>expect(pageErrors.get(page)).toEqual([]));

test('non-map Evidence loads only the two declared same-origin shell assets',async({page,context,baseURL})=>{
  const network=await observe(context,baseURL!);
  await page.goto('/#/evidence');
  await expect(page.getByRole('region',{name:'Public evidence records'})).toBeVisible();
  await expect(atlasAt(page)).toHaveCount(0);
  expect([...network.assets].sort()).toEqual(shellAssets);
  expect(network.outside).toEqual([]);
});

test('offline Atlas loads the shell and unchanged France evidence without the online pair',async({page,context,baseURL})=>{
  await optOut(context);
  const network=await observe(context,baseURL!);
  await page.goto(atlasRoute);
  await expectBundled(page);
  await expectFrenchEvidence(page);
  expect([...network.assets].sort()).toEqual(shellAssets);
  expect(network.outside).toEqual([]);
});

test('online Atlas opt-in fetches exactly its same-origin JS and CSS and renders the allowlisted fixture',async({page,context,baseURL})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:320,height:900});
  await optOut(context);
  const network=await observe(context,baseURL!,undefined,true);
  await page.goto(atlasRoute);
  await expectBundled(page);
  expect([...network.assets].sort()).toEqual(shellAssets);
  expect(network.outside).toEqual([]);
  await atlasAt(page).getByRole('button',{name:'Use detailed online map',exact:true}).press('Enter');
  await expect(detailedAt(page)).toHaveAttribute('data-atlas-ready','true',{timeout:35000});
  await expect(detailedAt(page).locator('canvas.maplibregl-canvas')).toBeVisible();
  await expect.poll(async()=>Number(await detailedAt(page).getAttribute('data-atlas-visible-vector-features'))).toBeGreaterThan(0);
  await expect(atlasAt(page).getByRole('link',{name:'OpenStreetMap contributors'})).toBeVisible();
  await expectFrenchEvidence(page);
  expect([...network.assets].sort()).toEqual([...shellAssets,...onlineAssets].sort());
  expect(network.outside).toContain(provider+'/styles/positron');
  expect(network.outside.some(url=>/\.pbf$/.test(url))).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

for(const [label,path] of [['JavaScript','/'+vectorJs],['stylesheet','/'+vectorCss]] as const){
  test('blocked online '+label+' fails closed without losing exact dated France evidence or its scope',async({page,context,baseURL})=>{
    let blocked=0;
    const network=await observe(context,baseURL!,(route,requested)=>{
      if(requested===path){blocked++;return route.abort();}
    });
    await page.goto(atlasRoute);
    await expect(atlasAt(page).getByText('Detailed basemap could not load; showing bundled geography.',{exact:true})).toBeVisible();
    await expectBundled(page);
    await expectFrenchEvidence(page);
    expect(blocked).toBeGreaterThan(0);
    expect([...new Set(network.assets)].sort()).toEqual([...shellAssets,...onlineAssets].sort());
    expect(network.outside).toEqual([]);
  });
}

test('a failed stylesheet requires a reload and then restores the detailed map without losing the scope',async({page,context,baseURL})=>{
  let rejectStylesheet=true;
  const network=await observe(context,baseURL!,(route,path)=>{
    if(rejectStylesheet&&path==='/'+vectorCss)return route.abort();
  },true);
  await page.goto(atlasRoute);
  const atlas=atlasAt(page);
  await expect(atlas.getByRole('button',{name:'Reload to try detailed online map',exact:true})).toBeVisible();
  await expect(atlas.getByRole('button',{name:'Use detailed online map',exact:true})).toHaveCount(0);
  await expectBundled(page);
  await expectFrenchEvidence(page);
  expect(network.outside).toEqual([]);
  const attempted=network.assets.filter(path=>path==='/'+vectorCss).length;
  rejectStylesheet=false;
  const cssReady=page.waitForResponse(response=>new URL(response.url()).pathname==='/'+vectorCss);
  await atlas.getByRole('button',{name:'Reload to try detailed online map',exact:true}).press('Enter');
  expect((await cssReady).ok()).toBe(true);
  await expect(detailedAt(page)).toHaveAttribute('data-atlas-ready','true',{timeout:35000});
  await expect(detailedAt(page).locator('canvas.maplibregl-canvas')).toHaveCSS('position','absolute');
  expect(network.assets.filter(path=>path==='/'+vectorCss).length).toBe(attempted+1);
  await expectFrenchEvidence(page);
  expect(network.outside).toContain(provider+'/styles/positron');
});

test('choosing offline during a pending chunk keeps exact dated France evidence after both chunks settle',async({page,context,baseURL})=>{
  let unblock!:()=>void;
  const gate=new Promise<void>(resolve=>unblock=resolve);
  const network=await observe(context,baseURL!,async(route,path)=>{
    if(onlineAssets.includes(path))await gate;
    await route.continue();
  });
  const atlas=atlasAt(page);
  try{
    await page.goto(atlasRoute,{waitUntil:'domcontentloaded'});
    await expect(atlas.getByRole('status').filter({hasText:'Loading detailed basemap…'})).toBeVisible();
    await expect.poll(()=>[...network.assets].sort()).toEqual([...shellAssets,...onlineAssets].sort());
    await atlas.getByRole('button',{name:'Use offline map',exact:true}).press('Enter');
    await expectBundled(page);
    const responses=onlineAssets.map(path=>page.waitForResponse(response=>new URL(response.url()).pathname===path));
    unblock();
    for(const response of await Promise.all(responses)){
      expect(response.ok()).toBe(true);
      expect(await response.finished()).toBeNull();
    }
    await expectFrenchEvidence(page);
    await expectBundled(page);
    await expect(atlas.getByText('Offline basemap · bundled geography',{exact:true})).toBeVisible();
    expect(network.outside).toEqual([]);
    expect([...network.assets].sort()).toEqual([...shellAssets,...onlineAssets].sort());
  }finally{
    unblock();
  }
});

for(const width of [320,1440])test(`Atlas mode keeps keyboard focus and scoped evidence at ${width}px`,async({page,context,baseURL})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width,height:900});
  const network=await observe(context,baseURL!,undefined,true);
  const atlas=atlasAt(page);
  const offline=atlas.getByRole('button',{name:'Use offline map',exact:true});
  const online=atlas.getByRole('button',{name:'Use detailed online map',exact:true});
  const key=width===320?'Enter':'Space';
  const loaded=async()=>{
    const map=detailedAt(page);
    await expect(map).toHaveAttribute('data-atlas-ready','true',{timeout:35000});
    await expect(map).toHaveAttribute('data-atlas-tiles-ready','true');
    await expect.poll(async()=>Number(await map.getAttribute('data-atlas-visible-vector-features'))).toBeGreaterThan(0);
  };
  await page.goto(atlasRoute);
  await loaded();
  const goOffline=async()=>{
    await offline.focus();
    await page.keyboard.press(key);
    await expect(online).toBeFocused({timeout:1500});
    await expectBundled(page);
    await expect(page).toHaveURL(atlasRoute);
  };
  await goOffline();
  // The workspace puts its location register after the renderer. Read its
  // country controls before its search, as laid out visually and in the DOM.
  const countries=atlas.getByRole('group',{name:'Atlas country selection',exact:true});
  await expect(countries.getByRole('button',{name:'France',exact:true})).toHaveAttribute('aria-pressed','true');
  const countryButtons=countries.getByRole('button');
  expect(await countryButtons.count()).toBeGreaterThanOrEqual(2);
  for(const countryButton of await countryButtons.all()){
    await page.keyboard.press('Tab');
    await expect(countryButton).toBeFocused();
  }
  await page.keyboard.press('Tab');
  await expect(atlas.getByRole('searchbox',{name:'Search atlas evidence'})).toBeFocused();
  await expect(page).toHaveURL(atlasRoute);
  await online.focus();
  await page.keyboard.press(key);
  await expect(offline).toBeFocused({timeout:1500});
  await loaded();
  await goOffline();
  const offlineTraffic=network.outside.length;
  await expectFrenchEvidence(page);
  const source=atlas.getByRole('link',{name:'Read atlas evidence for fda-facility-3001573851',exact:true});
  await source.press('Enter');
  await expect(page).toHaveURL(/record=fda-facility-3001573851/);
  await expect(page.getByRole('heading',{name:'Diagnostica Stago - Gennevilliers',exact:true})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(atlasRoute);
  await expect(source).toBeFocused();
  await expectBundled(page);
  await expect(online).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem('pharm3r-atlas-mode'))).toBe('offline');
  expect(network.outside.length).toBe(offlineTraffic);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
