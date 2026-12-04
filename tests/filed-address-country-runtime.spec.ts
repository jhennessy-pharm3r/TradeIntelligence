import {expect,test} from '@playwright/test';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {assertAssetInventory} from '../scripts/asset-profiles.mjs';
const paths:Record<string,{main:string;inset?:string}>=JSON.parse(
  readFileSync('src/filed-address-country-outlines.runtime.json','utf8'));

for(const width of [1440,320]){
  test(`${width}px exact generated paths drill to FDA evidence offline without requests`,async({page,context})=>{
    const requests:string[]=[];
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      requests.push(url.href);
      return url.origin==='http://127.0.0.1:4173'?route.continue():route.abort();
    });
    await page.setViewportSize({width,height:850});
    await page.goto('/#/organization?country=US');
    const facility=page.getByRole('region',{name:'FDA facility address records'});
    const disclosure=facility.getByRole('button',{name:'Show country outlines',exact:true});
    await expect(disclosure).toBeVisible();
    const loaded=[...requests];
    expect(loaded.every(u=>new URL(u).origin==='http://127.0.0.1:4173')).toBeTruthy();
    await context.setOffline(true);
    await disclosure.press('Enter');
    const outlines=facility.getByRole('group',{name:'Country outlines for filed addresses in view'});
    const list=facility.getByRole('list',{name:'FDA establishment IDs in view'});
    await expect(outlines.getByRole('button')).toHaveCount(4);
    for(const [code,label] of Object.entries({DE:'Germany (1)',FR:'France (2)',IE:'Ireland (1)',US:'United States (3)'})){
      const points=paths[code];
      const button=outlines.getByRole('button',{name:'Filter filed addresses by '+label,exact:true});
      await expect(button.locator('path').first()).toHaveAttribute('d',points.main);
      await expect(button.locator('path')).toHaveCount(code==='FR'?2:1);
      if(points.inset)await expect(button.locator('path').nth(1)).toHaveAttribute('d',points.inset);
    }
    await expect(outlines).toContainText('French Guiana inset');
    await expect(outlines).toContainText('Boundaries are generalized and de facto');
    const france=outlines.getByRole('button',{name:'Filter filed addresses by France (2)',exact:true});
    await france.press('Enter');
    await expect(france).toHaveAttribute('aria-pressed','true');
    await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('US');
    const fei=list.getByRole('link',{name:/3001573851/});
    await fei.press('Enter');
    await expect(facility.getByRole('article',{name:'Diagnostica Stago - Gennevilliers'})).toBeFocused();
    await page.goBack();
    await expect(fei).toBeFocused();
    await expect(france).toHaveAttribute('aria-pressed','true');
    await expect(page).toHaveURL(/#\/organization\?country=US$/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(context.pages()).toHaveLength(1);
    expect(requests).toEqual(loaded);
  });
}

test('production ships approved inline outlines and atlas projection, not the raw geometry or projector',()=>{
  const files=readdirSync('dist',{recursive:true}).map(String);
  const scripts=files.filter(p=>p.endsWith('.js'));
  const manifest=JSON.parse(readFileSync('dist/build-manifest.json','utf8'));
  const {entryJs,vectorJs}=assertAssetInventory(Object.keys(manifest.assets),manifest.assetProfile);
  expect(scripts.sort()).toEqual([entryJs,vectorJs].filter(Boolean).sort());
  expect(files.some(p=>/\.geojson$/.test(p))).toBeFalsy();
  const js=readFileSync(join('dist',entryJs),'utf8');
  const allJs=scripts.map(path=>readFileSync(join('dist',path),'utf8')).join('\n');
  for(const [code,path] of Object.entries(paths)){
    expect(js).toContain(path.main);
    if(path.inset){
      expect(code).toBe('FR');
      expect(js).toContain(path.inset);
    }
  }
  const geo=JSON.parse(readFileSync('lanes/cim-public-country-boundary/country-boundaries.geojson','utf8'));
  for(const feature of geo.features)
    expect(allJs).not.toContain(JSON.stringify(feature.geometry.coordinates).slice(0,100));
  // The independent full offline atlas is intentionally compiled into the
  // same allowlisted JS asset; absence of a generic GeoJSON type is no longer
  // a valid guard. Keep the raw archived outline and publisher inputs absent.
  expect(js).toContain('FeatureCollection');
  expect(js).toContain('Natural Earth');
  for(const raw of ['NE_ID','SOVEREIGNT','ne_110m_admin_0_countries.shp'])expect(allJs).not.toContain(raw);
  const atlas=JSON.parse(readFileSync('src/atlas/world-boundaries.json','utf8'));
  expect(atlas.features).toHaveLength(177);
  expect(atlas.features.every((f:{properties:Record<string,unknown>})=>Object.keys(f.properties).join(',')==='country')).toBe(true);
});
