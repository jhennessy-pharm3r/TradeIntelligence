import {expect,test} from '@playwright/test';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

test('offline 320px original FDA role observation retains its exact facility records, independent of listings and recalls',async({page,context},testInfo)=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1')return r.continue();
    outbound.push(u.href);return r.abort();
  });
  await page.setViewportSize({width:320,height:820});
  await page.goto('/#/organization?q=Gennevilliers&country=US');
  const reader=page.getByRole('region',{name:'FDA facility address records'});
  const detail=reader.getByRole('article',{name:'Diagnostica Stago - Gennevilliers'});
  const section=reader.getByRole('region',{name:'FDA-reported manufacturer and importer'});
  const list=reader.getByRole('list',{name:'FDA establishment IDs in view'});
  await list.getByRole('link',{name:/3001573851/}).press('Enter');
  await expect(detail).toBeFocused();
  await expect(page).toHaveURL(/#\/organization\?q=Gennevilliers&country=US&record=fda-facility-3001573851$/);
  await section.getByText('Read the archived FDA role observation',{exact:true}).press('Enter');
  await expect(section.getByRole('link',{name:'Weekly reporting scope and limitations (new tab)'})).toHaveCount(0);
  for(const label of ['Manufacturer identified by importer','Importer identified by manufacturer','2026-11-30','2026-12-01','Not reported']){
    await expect(section.getByText(label,{exact:true})).toBeVisible();
  }
  await expect(section).toContainText('FDA registration key 79431; filed country FR');
  await expect(section).toContainText('FDA registration key 12815; filed country US');
  await expect(section).toContainText('1597742044 (internal FDA file key, not a product REF, UDI, or customs identifier)');
  await expect(section).toContainText('Reg_Imp_ID_by_Manu.txt, logical record 115070');
  await expect(section).toContainText('Manu_ID_by_Imp.txt, logical record 90355');
  await expect(section).toContainText('customs importer-of-record status, or any shipment');
  await section.getByText('Show FDA archive fingerprints and original links',{exact:true}).click();
  await expect(section.getByRole('link',{name:/FDA .*\.txt ZIP/})).toHaveCount(3);
  await expect(section).toContainText('b21bcab768593b6023213613e4dc13ed8a6ece564b443641d16cc9cf7b1e4480');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await section.screenshot({path:testInfo.outputPath('reported-fda-manufacturer-importer-320px.png')});
  await expect(section).toContainText('outside your current search; clears search only');
  await section.getByRole('link',{name:'Open companion FDA facility record for FEI 2245451'}).click();
  await expect(page).toHaveURL(/#\/organization\?country=US&record=fda-facility-2245451$/);
  await expect(reader.getByRole('heading',{name:'FDA device listings: selected equipment'})).toBeVisible();
  await expect(reader.getByRole('heading',{name:'FDA device recall records for this FEI'})).toBeVisible();
  await expect(section.locator(':scope > details').filter({hasText:'Read the archived FDA role observation'})
    .getByText('2026-11-30',{exact:true})).toBeHidden();
  await section.getByText('Read the archived FDA role observation',{exact:true}).click();
  await expect(section).toContainText('FDA registration key 79431; filed country FR');
  await page.goBack();
  await expect(detail).toBeVisible();
  await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('US');
  await expect(page.getByRole('search').getByLabel('Search published evidence')).toHaveValue('Gennevilliers');
  await page.goBack();
  await expect(list.getByRole('link',{name:/3001573851/})).toBeVisible();
  await page.goto('/#/organization?country=US&record=fda-facility-3003565434');
  await expect(reader.getByRole('article',{name:'Diagnostica Stago - Taverny'})).toBeVisible();
  await expect(section.getByText('Read the archived FDA role observation',{exact:true})).toHaveCount(0);
  await expect(section.getByText('Read additional FDA registration reporting',{exact:true})).toBeVisible();
  await page.goto('/#/organization?country=US&record=fda-facility-3009022753');
  await expect(reader.getByRole('article',{name:'Unresolved in this snapshot'})).toBeVisible();
  await expect(section).toHaveCount(0);
  expect(outbound).toEqual([]);
});

test('built assets exclude the importer proof inventory, probe counts and unadmitted keys',()=>{
  const js=readdirSync('dist',{recursive:true}).filter(p=>String(p).endsWith('.js'))
    .map(p=>readFileSync(join('dist',String(p)),'utf8')).join('\n');
  expect(js).toContain('1597742044');
  expect(js).toContain('115070');
  for(const marker of [
    'other_exact_pair_source_rows_not_admitted','other_pairs_unassessed','candidate_pairs','importer_report_only_file_ids',
    'manufacturer_report_only_file_ids','admitted_role_source_rows','distinct_pair_file_ids',
    'data/stago/importer_relationships/normalized.json','d7cb94ac5d234b56e173d4d4fc3f4aae6c9c0f319d509e2ddae338b8e9370522',
    'illustrativeBilateralListedWitness','manufacturerReportRowIncludingHeader',
    'outsideMatrixHeldReporting','pairMatrixStatusCounts','unresolvedCounterpartyFei',
    '2019578742','1816693842'
  ])expect(js).not.toContain(marker);
});


test('additional FDA reports follow only exact filed identities and remain distinct offline',async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
    outbound.push(r.request().url());return r.abort();
  });
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/organization?country=US&record=fda-facility-3008386529');
  const known=page.getByRole('region',{name:'FDA-reported manufacturer and importer'});
  await expect(known.getByText('Read additional FDA registration reporting',{exact:true})).toBeVisible();
  await context.setOffline(true);
  await expect(known.getByText('Read the archived FDA role observation',{exact:true})).toHaveCount(0);
  const extra=known.locator('details').filter({hasText:'Read additional FDA registration reporting'});
  await extra.getByText('Read additional FDA registration reporting',{exact:true}).press('Space');
  await expect(extra.getByRole('heading')).toHaveCount(1);
  await expect(extra.getByRole('heading')).toHaveText(/TCOAG IRELAND LIMITED · FEI 3008386529/);
  await expect(extra.locator('dd')).toHaveText(['28','56','56','28','0','28','28 of 56']);
  await expect(extra).toContainText('not a role effective date');
  await expect(extra).toContainText('do not establish product identity');
  await expect(extra).toContainText('searched 7 verified registration keys in both reporting roles');
  await expect(extra).toContainText('reproduced 4 previously reviewed pairs');
  await expect(extra).toContainText('other 45 combinations, neither of these two weekly FDA files contained an exact match');
  await expect(extra).not.toContainText('57 reports for this importer key');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await extra.getByRole('link',{name:'Open companion FDA facility record for FEI 2245451'}).press('Enter');
  await expect(known.getByText('Read the archived FDA role observation',{exact:true})).toBeVisible();
  await extra.getByText('Read additional FDA registration reporting',{exact:true}).press('Space');
  await expect(extra.getByRole('heading')).toHaveCount(3);
  await expect(extra.getByRole('heading').filter({hasText:'Gennevilliers'})).toHaveCount(0);
  await expect(extra).toContainText('They do not include the separate Gennevilliers observation.');
  await expect(extra).toContainText('57 reports for this importer key and 1 unresolved manufacturer key');
  await expect(extra).toContainText('52 used a file ID also seen in a reviewed pair');
  await expect(extra).toContainText('these reports stay outside the counts above');
  await expect(extra.getByRole('link',{name:'Weekly reporting scope and limitations (new tab)'}))
    .toHaveAttribute('href',/blob\/e9db2e5ddb97155873ba3be6305cefbe353ff8f0\//);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goBack();
  await expect(page).toHaveURL(/record=fda-facility-3008386529$/);
  await expect(known.getByText('Read the archived FDA role observation',{exact:true})).toHaveCount(0);
  expect(outbound).toEqual([]);
});


for(const width of [320,1440])test('FDA registration report counts and listing denominator have distinct labels '+width,async({page,context})=>{
  await page.setViewportSize({width,height:900});
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
    outbound.push(r.request().url());return r.abort();
  });
  const region=page.getByRole('region',{name:'FDA-reported manufacturer and importer'});
  const open=async(fei:string)=>{
    await page.goto('/#/organization?country=US&record=fda-facility-'+fei);
    await region.getByText('Read additional FDA registration reporting',{exact:true}).press('Space');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  };
  const exactTerm=(name:string)=>region.locator('dt').filter({hasText:new RegExp('^'+name+'$')}).locator('xpath=following-sibling::dd[1]');
  await open('3003565434');
  await expect(exactTerm('Manufacturer report rows')).toHaveText('113');
  await expect(exactTerm('Importer report rows')).toHaveText('69');
  await expect(exactTerm('Distinct FDA file keys for this pair')).toHaveText('124');
  await expect(exactTerm('File keys with an exact manufacturer listing match')).toHaveText('114 of 124');
  await expect(region).toContainText('do not add the two report row counts');
  await open('3003943960');
  await expect(exactTerm('Manufacturer report rows')).toHaveText('4');
  await expect(exactTerm('File keys reported in both directions')).toHaveText('4');
  await expect(exactTerm('File keys in the manufacturer report only')).toHaveText('0');
  await expect(exactTerm('File keys in the importer report only')).toHaveText('7');
  await expect(exactTerm('File keys with an exact manufacturer listing match')).toHaveText('4 of 11');
  await expect(region).toContainText('A zero in an “only” row does not mean no reports were filed.');
  await expect(region).toContainText('do not establish product identity, current roles, ownership, trading partners, customs importer-of-record status or shipments');
  expect(outbound).toEqual([]);
});
