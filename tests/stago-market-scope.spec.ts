import {expect,test} from '@playwright/test';
import {existsSync,readFileSync} from 'node:fs';
import {assertAssetInventory,MARKET_FREE_PROFILE} from '../scripts/asset-profiles.mjs';

const retired=['market-index.json','market-2026-08.json','market-2026-09.json','market-2026-10.json','market-ndc-index.json'];
const routes=['market','market?view=companies','market?view=products','market?view=records','market?view=atlas','market?view=registry','market?view=sources','market/companies/3009530424','market?view=registry&origin=IN&fei=3009530424&q=unrelated-sentinel'];

test('public package has only the six approved retained assets; market files and download producers are absent',()=>{
  const manifest=JSON.parse(readFileSync('dist/build-manifest.json','utf8'));
  expect(manifest.assetProfile).toBe(MARKET_FREE_PROFILE);
  expect(Object.keys(manifest.assets)).toHaveLength(6);
  const paths=assertAssetInventory(Object.keys(manifest.assets),manifest.assetProfile);
  for(const name of retired)expect(existsSync('dist/data/'+name)).toBe(false);
  expect(readFileSync('dist/data/release.json').equals(readFileSync('public/data/release.json'))).toBe(true);
  const js=readFileSync('dist/'+paths.entryJs,'utf8');
  for(const name of retired)expect(js).not.toContain(name);
  expect(js).not.toContain('pharm3r-fda-market-intersections.csv');
});

test('neither shipped Atlas renderer contains the retired Market-only outline',()=>{
  const manifest=JSON.parse(readFileSync('dist/build-manifest.json','utf8'));
  const {entryJs,vectorJs}=assertAssetInventory(Object.keys(manifest.assets),manifest.assetProfile);
  // Consecutive vertices distinguish these retired Market shapes from the
  // retained world and regional Natural Earth context in the public package.
  const marketOnlyOutlines=[
    '[-122.84,49],[-120,49],[-117.03121,49],[-116.04818,49],[-113,49]',
    '[12.43916,41.898389],[12.430566,41.897559],[12.427539,41.900732],[12.430566,41.905469],[12.438379,41.906201]',
  ];
  const marketGeometry=readFileSync('src/atlas/market-boundaries.json','utf8');
  const retainedGeometry=['world-boundaries.json','natural-earth-regional.runtime.json']
    .map(name=>readFileSync('src/atlas/'+name,'utf8'));
  const shipped=[entryJs,vectorJs].map(path=>readFileSync('dist/'+path,'utf8'));
  for(const outline of marketOnlyOutlines){
    expect(marketGeometry).toContain(outline);
    for(const body of [...retainedGeometry,...shipped])expect(body.includes(outline)).toBe(false);
  }
});

test('retired data files cannot be requested directly from the production preview',async({request})=>{
  for(const name of retired){
    const r=await request.get('/data/'+name,{headers:{accept:'application/json'},maxRedirects:0});
    expect([404,410],name+' HTTP '+r.status()).toContain(r.status());
  }
});

for(const width of [320,1440])test('all retired market routes fail closed without loading evidence or leaking unrelated query scope at '+width,async({page},info)=>{
  await page.setViewportSize({width,height:900});
  const errors:string[]=[];
  page.on('pageerror',err=>errors.push(err.message));
  for(const route of routes){
    const requests:string[]=[];
    const observe=(r:{url():string})=>requests.push(new URL(r.url()).pathname);
    page.on('request',observe);
    await page.goto('/#/'+route);
    await page.reload();
    const main=page.locator('main');
    await expect(main.getByRole('heading',{name:'Market view retired',level:1})).toBeVisible();
    await expect(main.getByRole('search')).toHaveCount(0);
    await expect(main.getByRole('button',{name:/download|export/i})).toHaveCount(0);
    await expect(main.getByRole('navigation',{name:'Market workspaces'})).toHaveCount(0);
    await expect(main).not.toContainText('unrelated-sentinel');
    await expect(main).not.toContainText('3009530424');
    await expect(main.locator('a[href="#/products"]')).toBeVisible();
    expect(requests.filter(p=>p.includes('/data/'))).toEqual([]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    page.off('request',observe);
  }
  await page.screenshot({path:info.outputPath('retired-market-'+width+'.png')});
  await page.locator('main a[href="#/products"]').click();
  await expect(page).toHaveURL('/#/products');
  await expect(page.getByRole('search')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading',{name:'Market view retired',level:1})).toBeVisible();
  expect(errors).toEqual([]);
});

