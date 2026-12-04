import {expect,test} from '@playwright/test';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {assertAssetInventory} from '../scripts/asset-profiles.mjs';

const label='Original FDA Refusal Archives audit (2011–2013)';
const oldLabel='Original FDA Refusal Archives audit (2002–2006)';
const middleLabel='Original FDA Refusal Archives audit (2007–2010)';
const middleHash='50e5b988e5a9bef44087691232365e50ba67c2da55b9f45de706cb4ac40b988c';
const fixedLabel='Original FDA Refusal Archives audit (2024–Oct 2026)';
const fixedAuditOnly=['103,953','23,356','36,450','44,147','2026-10-23',
  'Previously published Irish refusal, control only.','Fixed file, not current or full October 2026 coverage.',
  'b05ff1b47ccd85b7f211c50c1aa92644625754dd69ec406180dd056c5970dbd5'];
const base='#/trade?q=Tcoag&country=US';
const historical='#/trade?q=Tcoag&country=US&refusalReport=DE&refusalPeriod=2014-2018';
const refusal='fda-refusal-line-ca5a98fe036e92e7ea23';

for(const width of [1440,320]){
  test(`${width}px original archive disclosure is fixed, keyboard-accessible and separate offline`,async({page,context})=>{
    const requested:string[]=[];
    await context.route('**/*',route=>{
      const u=new URL(route.request().url());
      requested.push(u.href);
      return u.origin==='http://127.0.0.1:4173'?route.continue():route.abort();
    });
    await page.setViewportSize({width,height:880});
    await page.goto('/'+base);
    const coverage=page.getByRole('region',{name:'What the FDA records cover',exact:true});
    const summary=coverage.getByText(label,{exact:true});
    const body=coverage.locator('details').filter({has:page.getByText(/^Original FDA Refusal Archives audit/)});
    const germ=page.getByRole('region',{name:'Germany-selected FDA refusal report',exact:true});
    const legacy=page.getByRole('region',{name:'FDA legacy report: two manufacturer identities checked',exact:true});
    await expect(summary).toBeVisible();
    await expect(body).not.toHaveAttribute('open','');
    await expect(coverage).toContainText('4 of 6 attempted archive groups replayed');
    await expect(coverage).toContainText('128 of 131 currently listed months have upstream-reported whole ZIP hashes');
    await expect(coverage).toContainText('shows no independently verified Shipment Details lines');
    await expect(legacy).toContainText('4,014 refusal lines');
    expect(requested.every(url=>new URL(url).origin==='http://127.0.0.1:4173')).toBeTruthy();
    const loaded=[...requested];
    await context.setOffline(true);
    await summary.press('Enter');
    await expect(summary).toBeFocused();
    await expect(body).toHaveAttribute('open','');
    await expect(body).toContainText('129,639 unique source lines screened.');
    await expect(body).toContainText('has no country filter and does not change with your search');
    await expect(body.getByRole('list',{name:'Original FDA refusal lines checked by year'}).getByRole('listitem'))
      .toHaveText(['2011: 84,752 source lines','2012: 23,413 source lines','2013: 21,474 source lines']);
    for(const [k,v] of Object.entries({'2011-01-03':'2011-01-03','2013-12-31':'2013-12-31','2026-11-30':'2026-11-30','2012-07-13':'2012-07-13'}))
      await expect(body.locator('time[datetime="'+k+'"]')).toHaveText(v);
    await expect(body).toContainText('Diagnostica Stago - Gennevilliers · FEI 3001573851 · logical record 29207');
    await expect(body).toContainText('TCOAG DEUTSCHLAND GMBH · FEI 3003943960 · logical record 1413');
    await expect(body).toContainText('No exact match for either pair in any of the three years.');
    await expect(body).toContainText('same-name/no-usable-FEI candidates');
    await expect(body).toContainText('No historical address was joined');
    await expect(body).toContainText('Existing Taverny refusal, control only.');
    await expect(body).toContainText('data record 97576 (physical line 97577 at the end of the record)');
    await expect(body).toContainText('does not establish company-wide zero refusals');
    await expect(body).toContainText('REFUSAL_ENTRY_2011_2013.csv · CRC32 251dadc5');
    await expect(body).toContainText('5fa927c5e8702772b4584495c75685081f58175697f705e49e90539a01f05638');
    await expect(body).toContainText('baa87cd79546f5f2120e0c79a209ade9c8e67f5f00b29b83ba64c50ed7afe677');
    await expect(body.getByRole('link',{name:'Open official FDA archive URL (new tab)',exact:true}))
      .toHaveAttribute('href','https://www.accessdata.fda.gov/scripts/importrefusals/downloads/Import_Refusal_2011-2013.zip');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await summary.press('Space');
    await expect(body).not.toHaveAttribute('open','');
    await expect(page.getByLabel('Search published evidence')).toHaveValue('Tcoag');
    await germ.getByRole('link',{name:'Open Germany refusal report evidence',exact:true}).press('Enter');
    await expect(germ).toContainText('Selected report period: 2019–2023.');
    await germ.getByRole('link',{name:'2014–2018',exact:true}).press('Enter');
    await expect.poll(()=>new URL(page.url()).hash).toBe(historical);
    await expect(germ).toContainText('2,360');
    await expect(germ).not.toContainText('129,639');
    await expect(legacy).toContainText('4,014 refusal lines');
    await page.goBack();
    await expect(germ).toContainText('1,752');
    await page.goBack();
    await expect.poll(()=>new URL(page.url()).hash).toBe(base);
    const opener=page.locator('a[data-finding-opener="finding:'+refusal+'"]');
    await opener.press('Enter');
    await expect.poll(()=>new URL(page.url()).hash).toBe(base+'&record='+refusal);
    await expect(summary).toHaveCount(0);
    await page.goBack();
    await expect(opener).toBeFocused();
    await expect(summary).toBeVisible();
    await page.getByLabel('Evidence jurisdiction').selectOption('FR');
    await expect(summary).toHaveCount(0);
    await expect(coverage).toContainText('4 of 6 attempted archive groups replayed');
    expect(context.pages()).toHaveLength(1);
    expect(requested).toEqual(loaded);
  });

  test(`${width}px four original periods are selectable offline without changing route history`,async({page,context})=>{
    const requested:string[]=[];
    await context.route('**/*',route=>{
      const u=new URL(route.request().url());
      requested.push(u.href);
      return u.origin==='http://127.0.0.1:4173'?route.continue():route.abort();
    });
    await page.setViewportSize({width,height:880});
    await page.goto('/'+base);
    const coverage=page.getByRole('region',{name:'What the FDA records cover',exact:true});
    const body=coverage.locator('details').filter({has:page.getByText(/^Original FDA Refusal Archives audit/)});
    const summary=body.locator('summary');
    const switches=body.getByRole('group',{name:'Original archive period',exact:true});
    const early=switches.getByRole('button',{name:'2002–2006',exact:true});
    const middle=switches.getByRole('button',{name:'2007–2010',exact:true});
    const late=switches.getByRole('button',{name:'2011–2013',exact:true});
    const fixed=switches.getByRole('button',{name:'2024–Oct 2026',exact:true});
    const germ=page.getByRole('region',{name:'Germany-selected FDA refusal report',exact:true});
    const legacy=page.getByRole('region',{name:'FDA legacy report: two manufacturer identities checked',exact:true});
    const years=body.getByRole('list',{name:'Original FDA refusal lines checked by year'}).getByRole('listitem');
    await expect(summary).toHaveText(label);
    await expect(body).not.toHaveAttribute('open','');
    await expect(switches).toBeHidden();
    expect(requested.every(u=>new URL(u).origin==='http://127.0.0.1:4173')).toBeTruthy();
    const loaded=[...requested];
    await context.setOffline(true);
    const length=await page.evaluate(()=>history.length);
    await summary.press('Enter');
    await expect(late).toHaveAttribute('aria-pressed','true');
    await expect(fixed).toHaveAttribute('aria-pressed','false');
    await expect(body).toContainText('129,639 unique source lines screened.');
    await expect(body).toContainText('Existing Taverny refusal, control only.');
    await early.press('Enter');
    await expect(early).toBeFocused();
    await expect(middle).toHaveAttribute('aria-pressed','false');
    await expect(early).toHaveAttribute('aria-pressed','true');
    await expect(late).toHaveAttribute('aria-pressed','false');
    await expect(summary).toHaveText(oldLabel);
    await expect(body.getByRole('status')).toHaveText('Selected original archive: 2002–2006. Each period has its own cohort and totals.');
    await expect(body).toContainText('91,411 unique source lines screened.');
    await expect(years).toHaveText(['2002: 16,989 source lines','2003: 17,611 source lines',
      '2004: 20,262 source lines','2005: 19,763 source lines','2006: 16,786 source lines']);
    for(const day of ['2002-01-01','2006-12-29','2026-11-30'])
      await expect(body.locator('time[datetime="'+day+'"]')).toHaveText(day);
    await expect(body).toContainText('DIAGNOSTICA STAGO, INC. · FEI 2245451 · logical record 71');
    await expect(body).toContainText('Diagnostica Stago - Gennevilliers · FEI 3001573851 · logical record 29207');
    await expect(body).toContainText('No exact match for either pair in any of the five years.');
    await expect(body).toContainText('same-name/no-usable-FEI candidates');
    await expect(body).toContainText('REFUSAL_ENTRY_2002_2006.csv · CRC32 8b9dfd48');
    await expect(body).toContainText('443c6bdb027cee14e85ce57e5f78e765e05ead8c693bea332f6bb9587d46e2f2');
    await expect(body).toContainText('febf742c57a64ea9dbbcc7e021459a47f0c940560c0a8cb6652e40a472d485ba');
    await expect(body.getByRole('link',{name:'Open official FDA archive URL (new tab)',exact:true}))
      .toHaveAttribute('href','https://www.accessdata.fda.gov/scripts/importrefusals/downloads/Import_Refusal_2002-2006.zip');
    await expect(body).not.toContainText(/129,639|68,110|221,050|Taverny|3003943960|2012-07-13|REFUSAL_ENTRY_2011_2013|no usable manufacturer FEI/);
    await early.press('Tab');
    await expect(middle).toBeFocused();
    await middle.press('Space');
    await expect(early).toHaveAttribute('aria-pressed','false');
    await expect(middle).toHaveAttribute('aria-pressed','true');
    await expect(late).toHaveAttribute('aria-pressed','false');
    await expect(summary).toHaveText(middleLabel);
    await expect(body.getByRole('status')).toContainText('Selected original archive: 2007–2010.');
    await expect(body).toContainText('68,110 unique source lines screened.');
    await expect(years).toHaveText(['2007: 16,263 source lines','2008: 16,716 source lines',
      '2009: 16,578 source lines','2010: 18,553 source lines']);
    for(const day of ['2007-01-03','2010-12-31','2026-11-30'])
      await expect(body.locator('time[datetime="'+day+'"]')).toHaveText(day);
    await expect(body).toContainText('DIAGNOSTICA STAGO, INC. · FEI 2245451 · logical record 71');
    await expect(body).toContainText('Diagnostica Stago - Gennevilliers · FEI 3001573851 · logical record 29207');
    await expect(body).toContainText('No exact match for either pair in any of the four years.');
    await expect(body).toContainText('456 source lines had no usable manufacturer FEI.');
    await expect(body).toContainText('they cannot confirm or exclude an exact FEI/name match');
    await expect(body).toContainText('does not establish company-wide zero refusals');
    await expect(body).toContainText('REFUSAL_ENTRY_2007_2010.csv · CRC32 95dcd705');
    await expect(body).toContainText(middleHash);
    await expect(body).toContainText('29ceed6b44ad36d5b0d987b9c666e8428b25ed03df19fd14656a4a895394f125');
    await expect(body.getByRole('link',{name:'Open official FDA archive URL (new tab)',exact:true}))
      .toHaveAttribute('href','https://www.accessdata.fda.gov/scripts/importrefusals/downloads/Import_Refusal_2007-2010.zip');
    await expect(body).not.toContainText(/91,411|129,639|159,521|197,749|221,050|289,160|Taverny|3003943960|2012-07-13|REFUSAL_ENTRY_2011_2013|REFUSAL_ENTRY_2002_2006/);
    await expect(legacy).toContainText('4,014 refusal lines');
    await expect(coverage).toContainText('4 of 6 attempted archive groups replayed');
    await expect(coverage).toContainText('128 of 131 currently listed months have upstream-reported whole ZIP hashes');
    await expect(coverage).toContainText('shows no independently verified Shipment Details lines');
    await expect(page.getByLabel('Search published evidence')).toHaveValue('Tcoag');
    await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('US');
    expect(new URL(page.url()).hash).toBe(base);
    expect(await page.evaluate(()=>history.length)).toBe(length);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await germ.getByRole('link',{name:'Open Germany refusal report evidence',exact:true}).press('Enter');
    await expect(germ).toContainText('1,752');
    await expect(germ).not.toContainText(/91,411|68,110/);
    await page.goBack();
    await expect.poll(()=>new URL(page.url()).hash).toBe(base);
    await expect(summary).toHaveText(middleLabel);
    await expect(body).toHaveAttribute('open','');
    await late.press('Space');
    await expect(late).toBeFocused();
    await expect(late).toHaveAttribute('aria-pressed','true');
    await expect(summary).toHaveText(label);
    await expect(body).toContainText('129,639 unique source lines screened.');
    await expect(body).toContainText('Existing Taverny refusal, control only.');
    await expect(body).not.toContainText(/91,411|68,110|103,953|221,050|FEI 2245451|REFUSAL_ENTRY_2002_2006|no usable manufacturer FEI/);
    const lengthBeforeFixed=await page.evaluate(()=>history.length);
    await late.press('Tab');
    await expect(fixed).toBeFocused();
    await fixed.press('Enter');
    await expect(fixed).toBeFocused();
    await expect(fixed).toHaveAttribute('aria-pressed','true');
    for(const option of [early,middle,late])await expect(option).toHaveAttribute('aria-pressed','false');
    await expect(summary).toHaveText(fixedLabel);
    await expect(body.getByRole('status')).toContainText('Selected original archive: 2024–Oct 2026.');
    for(const value of fixedAuditOnly)await expect(body).toContainText(value);
    await expect(years).toHaveText(['2024: 23,356 source lines','2025: 36,450 source lines',
      '2026 (through October 23): 44,147 source lines']);
    for(const day of ['2024-01-02','2026-10-23','2026-11-30'])
      await expect(body.locator('time[datetime="'+day+'"]')).toHaveText(day);
    await expect(body).toContainText('0 duplicate source keys; 0 unusable manufacturer FEIs.');
    await expect(body).toContainText('DIAGNOSTICA STAGO, INC. · FEI 2245451 · logical record 71');
    await expect(body).toContainText('Diagnostica Stago - Gennevilliers · FEI 3001573851 · logical record 29207');
    await expect(body).toContainText('No exact match for either pair in this fixed file.');
    await expect(body).toContainText('does not establish company-wide zero refusals');
    await expect(body).toContainText('REFUSAL_ENTRY_2024-Oct2026.csv · CRC32 87d108f3');
    await expect(body).toContainText('3600b9473c27352272a1abb58593331681cda5f3bf6260fdd5438212e33b164a');
    await expect(body.getByRole('link',{name:'Open official FDA rolling archive URL (file may differ; new tab)',exact:true}))
      .toHaveAttribute('href','https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2024-present.zip');
    await expect(body).not.toContainText(/91,411|68,110|129,639|393,113|Taverny|2026-04-21|50318|50319|3009022753|Southern Cross Road|fda-refusal-line-ca5a98fe/);
    await expect(body.getByRole('link')).toHaveCount(1);
    expect(new URL(page.url()).hash).toBe(base);
    expect(await page.evaluate(()=>history.length)).toBe(lengthBeforeFixed);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const opener=page.locator('a[data-finding-opener="finding:'+refusal+'"]');
    await opener.press('Enter');
    await expect.poll(()=>new URL(page.url()).hash).toBe(base+'&record='+refusal);
    await expect(summary).toHaveCount(0);
    const irish=page.getByRole('article',{name:'Tcoag Ireland Limited'});
    await expect(irish).toBeVisible();
    for(const value of fixedAuditOnly)await expect(irish).not.toContainText(value);
    await page.goBack();
    await expect(opener).toBeFocused();
    await expect(summary).toHaveText(label);
    await expect(body).not.toHaveAttribute('open','');
    await page.getByLabel('Evidence jurisdiction').selectOption('DE');
    await expect(summary).toHaveCount(0);
    expect(context.pages()).toHaveLength(1);
    expect(requested).toEqual(loaded);
  });
}

test('supporting archive proof is absent from evidence exports',async({page})=>{
  await page.goto('/#/evidence');
  await expect(page.getByText(label,{exact:true})).toHaveCount(0);
  await expect(page.getByText(oldLabel,{exact:true})).toHaveCount(0);
  await expect(page.getByText(middleLabel,{exact:true})).toHaveCount(0);
  await expect(page.getByText(fixedLabel,{exact:true})).toHaveCount(0);
  for(const format of ['JSON','CSV']){
    const download=page.waitForEvent('download');
    await page.getByRole('button',{name:new RegExp('Download '+format)}).click();
    const stream=await (await download).createReadStream();
    const buffers=[];
    for await(const chunk of stream)buffers.push(Buffer.from(chunk));
    const text=Buffer.concat(buffers).toString('utf8');
    if(format==='JSON')expect(()=>JSON.parse(text)).not.toThrow();
    expect(text).not.toMatch(/"rows":\s*(91411|68110|129639|103953)|same_name_no_usable_fei|Original FDA Refusal Archives audit/);
    expect(text).not.toContain(middleHash);
    for(const value of fixedAuditOnly)expect(text).not.toContain(value);
    expect(text).not.toContain('443c6bdb027cee14e85ce57e5f78e765e05ead8c693bea332f6bb9587d46e2f2');
  }
});

test('production scripts contain supporting allowlist but not original replay internals',()=>{
  const paths=readdirSync('dist',{recursive:true}).map(String).filter(p=>p.endsWith('.js'));
  const manifest=JSON.parse(readFileSync('dist/build-manifest.json','utf8'));
  const {entryJs,vectorJs}=assertAssetInventory(Object.keys(manifest.assets),manifest.assetProfile);
  expect(paths.sort()).toEqual([entryJs,vectorJs].filter(Boolean).sort());
  const js=readFileSync(join('dist',entryJs),'utf8');
  const allJs=paths.map(p=>readFileSync(join('dist',p),'utf8')).join('\n');
  expect(js).toContain('Original FDA Refusal Archives audit (');
  expect(js).toContain('REFUSAL_ENTRY_2011_2013.csv');
  expect(js).toContain('REFUSAL_ENTRY_2002_2006.csv');
  expect(js).toContain('REFUSAL_ENTRY_2007_2010.csv');
  for(const marker of ['target_results','same_name_no_usable_fei','historical_refusal_address_join',
    'MFG_FIRM_FEI_NUM','e6203d89263160fb1491fe71e34904d1fc832bc86356b773dad473c2c9c649a3',
    'a14f6a4d2f98549c483dd6a9b06593848b93b2e12ffe0edb81736d5012d55c06','historical_address_join','noncohort_structural_controls','zero_fei','blank_fei',
    '7b8b8ae679c094d223fc2bd43228ca8f8255cd63d459a395d6ae6be65760785e',
    'source_rows_by_refusal_month','earlier_receipt_sha256',
    'ef2338672c6db57c27837d4d496e186a6a9cddf22fb253ef265885a3af58ade3']){
    expect(allJs).not.toContain(marker);
  }
});
