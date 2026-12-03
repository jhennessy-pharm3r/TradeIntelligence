import {assertAssetInventory} from '../scripts/asset-profiles.mjs';
import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

for(const width of [320,1440])test('French statistical geocodes stay supporting, exact and offline at '+width+'px',async({page,context},info)=>{
  const requests:string[]=[],outside:string[]=[]; page.on('request',r=>requests.push(r.url()));
  await context.route('**/*',r=>{if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();outside.push(r.request().url());return r.abort();});
  await page.setViewportSize({width,height:900});
  await page.goto('/#/organization');
  const old=page.getByRole('region',{name:'French Sirene register evidence',exact:true});
  const panel=page.getByRole('region',{name:'French statistical geocode evidence',exact:true});
  const visits=page.getByRole('region',{name:'French administrative inspection evidence',exact:true});
  await expect(panel).toHaveCount(0);
  const entry=old.getByRole('link',{name:'View French Sirene evidence',exact:true});
  await expect(entry).toBeVisible();
  const init=[...requests];await context.setOffline(true);
  await entry.press('Enter');
  await expect(page).toHaveURL('/#/organization?country=FR');
  await expect(panel.getByRole('article')).toHaveCount(6);
  await expect(panel).toContainText('No coordinates or map points are published here');
  await expect(old.getByRole('region',{name:'Selected establishment entries'}).getByRole('article')).toHaveCount(13);
  await panel.getByText('Audit the Insee source and capture limits',{exact:true}).press('Space');
  await expect(panel).toContainText('49 ranges, 13,141,962 bytes; 48 ranges matched');
  await expect(panel).toContainText('did not match the catalogue checksum');
  await expect(panel.getByRole('link',{name:/Insee dataset and resource/})).toHaveAttribute('href',/resource_id=672007af-0146-491f-835c-8314d63fa44e$/);
  const search=page.getByRole('search').getByLabel('Search published evidence',{exact:true});
  const query=async (key:string)=>{
    await search.fill(key);await search.press('Enter');
    await expect(page).toHaveURL('/#/organization?q='+key+'&country=FR');
  };
  await query('30515140900078');
  await expect(panel.getByRole('article')).toHaveCount(1);
  await expect(panel.getByRole('article')).toContainText('Taverny (95607)');
  await expect(visits.getByRole('list',{name:'Inspection visit dates'}).getByRole('listitem')).toHaveCount(2);
  const audit=panel.getByText('Audit statistical record 30515140900078',{exact:true});
  await audit.press('Space');await expect(audit).toBeFocused();
  await expect(panel).toContainText('Row group 22, row 64697 within group, file row 2788822.');
  await query('30515140900144');
  await expect(panel.getByRole('article')).toHaveCount(1);
  await expect(panel.getByRole('heading',{name:'Statistical record for SIRET 30515140900144'})).toBeVisible();
  await expect(visits).toHaveCount(0);
  await page.goBack();await expect(search).toHaveValue('30515140900078');await expect(visits).toBeVisible();
  await page.goForward();await expect(search).toHaveValue('30515140900144');await expect(visits).toHaveCount(0);
  await query('30515140900136');
  const bal=panel.getByRole('region',{name:'Separate Asnières municipal entrance record'});
  await expect(bal).toContainText('different positions');
  await expect(bal).toContainText('2024-07-01');
  await expect(bal).toContainText('2026-12-02');
  await bal.getByText('Audit the separate municipal record',{exact:true}).press('Enter');
  await expect(bal).toContainText('3ad1218a-8c0e-48de-a720-19f7a94287a6');
  await expect(panel).not.toContainText(/Rue |Avenue |Allée |longitude|latitude|\b\d{1,7}\.\d{3,}\b/i);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await panel.screenshot({path:info.outputPath('fr-statistical-'+width+'.png')});
  await query('30515140900079');
  await expect(panel.getByRole('article')).toHaveCount(0);
  await expect(panel).toContainText('does not establish absence from the register');
  await page.evaluate(()=>{location.hash='/evidence';});
  await expect(panel).toHaveCount(0);
  const exportPromise=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download JSON',exact:true}).press('Enter');
  const download=await exportPromise, exported=readFileSync((await download.path())!,'utf8');
  expect(JSON.parse(exported).rows).toHaveLength(122);
  expect(exported).not.toMatch(/French statistical geocode|3ad1218a|672007af|30515140900144/);
  expect(outside).toEqual([]);expect(requests).toEqual(init);
});

test('compiled package has no source payload, Parquet chunk fingerprints or exact source coordinate fields',()=>{
  const root='dist', manifest=JSON.parse(readFileSync(root+'/build-manifest.json','utf8'));
  const {entryJs}=assertAssetInventory(Object.keys(manifest.assets),manifest.assetProfile);
  expect(Object.keys(manifest.assets).filter(p=>p.startsWith('data/')).sort()).toEqual(['data/market-2026-08.json','data/market-2026-09.json','data/market-2026-10.json','data/market-index.json','data/market-ndc-index.json','data/release.json']);
  expect(readFileSync(root+'/'+entryJs,'utf8')).toContain('French statistical geocode evidence');
  for(const path of Object.keys(manifest.assets).filter(f=>f.endsWith('.js'))){
    const js=readFileSync(root+'/'+path,'utf8');
    for(const mark of ['825094777','x_longitude','y_latitude','3989c00dfdc345ec8bd71dd6d0fec862-99','d2dc9cc4c17fd635a39c633e069527d7800692febc1380ffe0bde36ac1627b4a','geoloc-geolocalisationetablissement-sirene-pour-etudes-statistiques-parquet.parquet'])expect(js).not.toContain(mark);
  }
  expect(manifest.assets['data/release.json'].sha256).toBe('ce78d4e9a1db6e8b9040de3550693e6165c41e178059b5b5f9d94bc148d990d9');
});
