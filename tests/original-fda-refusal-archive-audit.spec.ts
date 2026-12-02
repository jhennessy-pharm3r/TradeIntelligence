import {expect,test} from '@playwright/test';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';

const label='Original FDA Refusal Archives audit (2011–2013)';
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
    const body=coverage.locator('details');
    const germ=page.getByRole('region',{name:'Germany-selected FDA refusal report',exact:true});
    const legacy=page.getByRole('region',{name:'FDA legacy report: two manufacturer identities checked',exact:true});
    await expect(summary).toBeVisible();
    await expect(body).not.toHaveAttribute('open','');
    await expect(coverage).toContainText('4 of 6 attempted archive groups replayed');
    await expect(coverage).toContainText('No Shipment Details records are shown');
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
}

test('supporting archive proof is absent from evidence exports',async({page})=>{
  await page.goto('/#/evidence');
  await expect(page.getByText(label,{exact:true})).toHaveCount(0);
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:/Download JSON/}).click();
  const stream=await (await download).createReadStream();
  const buffers=[];
  for await(const chunk of stream)buffers.push(Buffer.from(chunk));
  const payload=JSON.parse(Buffer.concat(buffers).toString('utf8'));
  expect(JSON.stringify(payload)).not.toMatch(/129639|same_name_no_usable_fei|Original FDA Refusal Archives audit/);
});

test('production scripts contain supporting allowlist but not original replay internals',()=>{
  const paths=readdirSync('dist',{recursive:true}).map(String).filter(p=>p.endsWith('.js'));
  const js=paths.map(p=>readFileSync(join('dist',p),'utf8')).join('\n');
  expect(paths).toHaveLength(1);
  expect(js).toContain('Original FDA Refusal Archives audit (2011–2013)');
  for(const marker of ['target_results','same_name_no_usable_fei','historical_refusal_address_join',
    'MFG_FIRM_FEI_NUM','e6203d89263160fb1491fe71e34904d1fc832bc86356b773dad473c2c9c649a3']){
    expect(js).not.toContain(marker);
  }
});
