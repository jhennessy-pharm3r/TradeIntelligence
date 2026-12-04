import {expect,test} from '@playwright/test';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

test('Italy register is offline and keeps both ST GENESIA keys, dates and search history separate',async({page,context},testInfo)=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
    outbound.push(r.request().url());return r.abort();
  });
  await page.setViewportSize({width:320,height:800});
  await page.goto('/#/products?q=ST%20GENESIA');
  const section=page.getByRole('region',{name:'Italy Ministry of Health instrument register records'});
  const entry=page.getByRole('region',{name:'Equipment records by regulator'}).getByRole('link',{name:'View Italy Ministry of Health instrument register records'});
  await entry.press('Enter');
  await expect(page).toHaveURL(/country=IT/);
  await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('IT');
  const list=section.getByRole('region',{name:'Reviewed ordinary instrument records'});
  await expect(list.locator('summary')).toHaveCount(2);
  for(const [key,date,row] of [['1/2172798','2021-11-14',1543568],['1/2294393','2022-09-02',1656478]] as const){
    const detail=list.locator('details').filter({hasText:key});
    await detail.locator('summary').press('Enter');
    await expect(detail.getByText(date,{exact:true})).toBeVisible();
    await expect(detail).toContainText('Initial notification completed');
    await expect(detail).toContainText('not a licence issue or approval date');
    await expect(detail).toContainText('logical record '+row);
  }
  await expect(section).toContainText('not establish current authorization');
  await expect(section).toContainText('These records can be exported from the supporting Products table.');
  await expect(section).toContainText('They do not count as published findings or appear in Evidence downloads.');
  await section.getByText('Audit register source fingerprints',{exact:true}).press('Enter');
  await expect(section).toContainText('fd550af1d0743f3fc1e0d53bd2a13bb53a1393f77088fea124aaf3801ccd1d02');
  await expect(section).toContainText('49831d399548b34900f9d56daa6d376cd2965e43d8d0caaa74fbaf6f2c101a40');
  await expect(section.getByRole('link',{name:'Italian Open Data Licence v2.0 (new tab)'})).toHaveAttribute('href','https://www.dati.gov.it/iodl/2.0/');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await section.screenshot({path:testInfo.outputPath('italy-ordinary-instrument-register-320.png')});
  await page.goBack();
  await expect(entry).toBeVisible();
  await expect(page.getByRole('search').getByLabel('Search published evidence')).toHaveValue('ST GENESIA');
  await page.goto('/#/products?q=1%2F2294393&country=IT');
  await expect(list.locator('summary')).toHaveCount(1);
  await page.goto('/#/products?q=2294393&country=IT');
  await expect(list.locator('summary')).toHaveText('ST GENESIA · 1/2294393');
  await page.goto('/#/products?q=22943930&country=IT');
  await expect(list).toContainText('not evidence of absence');
  await page.goto('/#/products?country=TW');
  await expect(section).toHaveCount(0);
  await expect(page.getByRole('region',{name:'Taiwan FDA instrument licence records'})).toBeVisible();
  expect(outbound).toEqual([]);
});

test('Italian runtime omits broad proof counts, manufacturer taxes and unselected keys',()=>{
  const js=readdirSync('dist',{recursive:true}).filter(p=>String(p).endsWith('.js'))
    .map(p=>readFileSync(join('dist',String(p)),'utf8')).join('\n');
  expect(js).toContain('1/2294393');
  for(const marker of ['ordinaryInstrumentSourceRows','otherExactManufacturerRowsUnselected','separateHardwareAccessoryRowsExcluded',
                        '2456008','529533140','1/2506284','PARTITAIVA_VATNUMBER_MAND','data_fine_commercio'])
    expect(js).not.toContain(marker);
});

for(const width of [320,1440])test(`Italy weekly change note is offline and scoped to the exact register, not search results at ${width}px`,async({page,context},testInfo)=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
    outbound.push(r.request().url());return r.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/products');
  const entry=page.getByRole('link',{name:'View Italy Ministry of Health instrument register records',exact:true});
  const section=page.getByRole('region',{name:'Italy Ministry of Health instrument register records',exact:true});
  const note=section.getByRole('note').filter({hasText:'Weekly archive check'});
  const allNotes=page.getByRole('note').filter({hasText:'Weekly archive check'});
  const search=page.getByRole('search').getByLabel('Search published evidence');
  // The entry confirms the release has loaded; an absent note alone does not.
  await expect(entry).toBeVisible();
  await expect(allNotes).toHaveCount(0);
  await context.setOffline(true);
  await entry.press('Enter');
  await expect(note).toBeVisible();
  await expect(note).toContainText('November 16, 23 and 30, 2026');
  await expect(note).toContainText('change files matched none of the 10 reviewed type × RDM identifiers');
  await expect(note).toContainText('does not establish absence from the full register, current authorization or availability');
  await expect(note).toContainText('VAT coverage was incomplete');
  const auditLink=note.getByRole('link',{name:'Ministry archive index (new tab)'});
  await expect(auditLink).toHaveAttribute('rel','noreferrer');
  await expect(auditLink).toHaveAttribute('href','https://www.dati.salute.gov.it/it/dataset/dispositivi-medici-variazioni-settimanali/');
  const list=section.getByRole('region',{name:'Reviewed ordinary instrument records'});
  await expect(list.locator('summary')).toHaveCount(10);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await note.screenshot({path:testInfo.outputPath(`italy-weekly-note-${width}.png`)});
  await page.goBack();
  await expect(entry).toBeFocused();
  await expect(allNotes).toHaveCount(0);
  await page.goForward();
  await expect(note).toBeVisible();
  await search.fill('1/2294393');await search.press('Enter');
  await expect(list.locator('summary')).toHaveCount(1);
  await expect(note).toContainText('none of the 10 reviewed');
  await search.fill('nonexistent-test-key');await search.press('Enter');
  await expect(list).toContainText('No reviewed instrument records match this search');
  await expect(note).toContainText('none of the 10 reviewed');
  await page.evaluate(()=>{location.hash='#/products?country=TW'});
  await expect(page.getByRole('region',{name:'Taiwan FDA instrument licence records'})).toBeVisible();
  await expect(allNotes).toHaveCount(0);
  expect(outbound).toEqual([]);
});

test('Italy records export from their supporting Products table but not published Evidence',async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
    outbound.push(r.request().url());return r.abort();
  });
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/products?country=IT&q=ST+GENESIA');
  const register=page.getByRole('region',{name:'Italy Ministry of Health instrument register records',exact:true});
  await expect(register).toContainText('These records can be exported from the supporting Products table.');
  await expect(register).toContainText('They do not count as published findings or appear in Evidence downloads.');
  const table=page.getByRole('region',{name:'Italy · Ministry of Health register',exact:true});
  await expect(table.locator('[data-analytical-row]')).toHaveCount(2);
  await context.setOffline(true);
  const [download]=await Promise.all([page.waitForEvent('download'),table.getByRole('button',{name:'Export table JSON'}).press('Enter')]);
  const supporting=JSON.parse(readFileSync((await download.path())!,'utf8'));
  expect(supporting).toMatchObject({dataset:'product-italy',cohort:'supporting',row_count:2});
  expect(supporting.rows.map((row:{row_id:string})=>row.row_id).sort()).toEqual(['italy-rdm:1/2172798','italy-rdm:1/2294393']);
  for(const row of supporting.rows)expect(row.detail_route).toMatch(/^#\/products\?country=IT&at-products-cohort=italy&at-products-observation=italy-rdm/);
  expect(JSON.stringify(supporting)).not.toContain('q=');

  await page.evaluate(()=>{location.hash='#/evidence?country=IT';});
  const evidence=page.getByRole('region',{name:'Download evidence in view',exact:true});
  await expect(evidence.getByRole('status')).toHaveText('No findings match this view. No files are available to download.');
  await expect(evidence.getByRole('button',{name:'Download JSON'})).toBeDisabled();
  await expect(evidence.getByRole('button',{name:'Download CSV'})).toBeDisabled();
  await page.goBack();
  await expect(table.locator('[data-analytical-row]')).toHaveCount(2);
  await expect(register).toContainText('They do not count as published findings or appear in Evidence downloads.');
  expect(outbound).toEqual([]);
});
