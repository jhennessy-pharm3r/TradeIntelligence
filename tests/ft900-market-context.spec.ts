import {createHash} from 'node:crypto';
import {expect,test,type BrowserContext,type Page} from '@playwright/test';

const region=(page:Page)=>page.getByRole('region',{name:'U.S. national import context',exact:true});
const findings=(page:Page)=>page.getByRole('region',{name:'Findings you can verify',exact:true});
const jurisdiction=(page:Page)=>page.getByRole('search').getByLabel('Evidence jurisdiction');
const search=(page:Page)=>page.getByRole('search').getByLabel('Search published evidence');
const hashIs=async(page:Page,hash:string)=>await expect.poll(()=>new URL(page.url()).hash).toBe(hash);
const target='/#/trade';
const tableName='As published · millions of U.S. dollars · seasonally adjusted';

async function openTrade(page:Page,context:BrowserContext,width:number,height:number){
  const external:string[]=[],requests:string[]=[];
  page.on('request',r=>requests.push(r.url()));
  await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin==='http://127.0.0.1:4173')return route.continue();
    external.push(u.href);
    return route.abort();
  });
  await page.setViewportSize({width,height});
  await page.goto(target);
  await expect(region(page)).toBeVisible();
  await expect(findings(page)).toContainText('2 records in view');
  return {external,requests};
}

test('Trade desktop reads the fixed FT900 aggregate and audited four-asset preview without external requests',async({page,context},info)=>{
  const {external,requests}=await openTrade(page,context,1440,900);
  const panel=region(page);
  const table=panel.getByRole('table',{name:tableName,exact:true});
  await expect(panel).toContainText('one fixed historical release, not a current estimate');
  await expect(panel.locator('time')).toHaveAttribute('datetime','2026-10-06');
  await expect(panel.locator('time')).toHaveText('October 6, 2026');
  await expect(panel).toContainText('These national figures do not show Stago or any other company’s imports');
  await expect(panel).toContainText('the evidence jurisdiction filter does not select an origin or destination');
  await expect(panel).toContainText('Census basis (not balance of payments)');
  await expect(panel).toContainText('CBP-appraised merchandise value, excluding import duties, freight, insurance and other import charges');
  await expect(panel).toContainText('January through August in each year');
  await expect(panel).toContainText('not calculated from the displayed rounded values');
  const values=[
    ['August 2026','5,645'],['July 2026 (R)','5,139'],['Monthly Change','+507'],
    ['Year-to-Date 2026','42,265'],['Year-to-Date 2025','44,973'],['Year-to-Date Change','−2,709'],
  ];
  await expect(table.getByRole('row')).toHaveCount(7);
  for(const [name,value] of values){
    const row=table.getByRole('row').filter({has:table.getByRole('rowheader',{name,exact:true})});
    await expect(row.getByRole('cell')).toHaveText(value);
  }

  const manifestRes=await page.request.get('/build-manifest.json');
  expect(manifestRes.ok()).toBe(true);
  const manifestBytes=await manifestRes.body();
  const manifest=JSON.parse(manifestBytes.toString());
  expect(manifest.algorithm).toBe('sha256');
  expect(manifest.releaseId).toBe('integrated-2026-12-02-1126c277b2e0');
  expect(Object.keys(manifest.assets)).toHaveLength(4);
  expect(manifest.assets['data/release.json'].sha256).toBe('d12e977a850735201d11d27d7dafcea330d8b923f3fb9bfe5d5d922cd04fba35');
  for(const [path,pin] of Object.entries(manifest.assets) as [string,{sha256:string,bytes:number}][]){
    const asset=await page.request.get('/'+path);
    expect(asset.ok()).toBe(true);
    const bytes=await asset.body();
    expect(bytes.length).toBe(pin.bytes);
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(pin.sha256);
    if(path.endsWith('.js'))expect(bytes.toString()).not.toMatch(/same statistical release, alternate official format|additionalRowsAdmitted|headerCells|censusBasisCell|memberBytes|ft900_2608\.pdf#page=27/);
  }
  const manifestHash=createHash('sha256').update(manifestBytes).digest('hex');
  console.log('FT900 BUILD MANIFEST SHA-256 '+manifestHash);
  await info.attach('ft900-qualified-build-manifest',{path:'dist/build-manifest.json',contentType:'application/json'});

  const loaded=requests.length;
  await context.setOffline(true);
  const audit=panel.locator('summary');
  await audit.focus();
  await audit.press('Enter');
  await expect(audit).toBeFocused();
  await expect(panel).toContainText('Two formats from the same release, not two observations');
  await expect(panel).toContainText('Exhibit 8, Part A');
  await expect(panel).toContainText('PDF page 29 (printed 10)');
  await expect(panel).toContainText('exh8.xlsx, sheet 8, A86:G86');
  await expect(panel.getByRole('link',{name:'Open original PDF (new tab)',exact:true})).toHaveAttribute('href','https://www.census.gov/foreign-trade/Press-Release/ft900/ft900_2608.pdf#page=29');
  await expect(panel.getByRole('link',{name:'Open original workbook ZIP (new tab)',exact:true})).toHaveAttribute('href','https://www.census.gov/foreign-trade/Press-Release/ft900/ft900xlsx_2608.zip');
  await audit.press('Enter');
  await expect(panel.getByRole('link',{name:'Open original PDF (new tab)',exact:true})).not.toBeVisible();
  expect(requests).toHaveLength(loaded);
  expect(external).toEqual([]);
});

test('320px Trade preserves scope and native Back offline; national figures never follow a finding or search',async({page,context})=>{
  const {external,requests}=await openTrade(page,context,320,850);
  const panel=region(page);
  const table=panel.getByRole('table',{name:tableName,exact:true});
  await hashIs(page,'#/trade');
  await expect(jurisdiction(page)).toHaveValue('');
  await expect(table).toBeVisible();
  const loaded=requests.length;
  await context.setOffline(true);

  await jurisdiction(page).selectOption('US');
  await hashIs(page,'#/trade?country=US');
  await expect(jurisdiction(page)).toHaveValue('US');
  await expect(table).toBeVisible();
  await expect(table.getByRole('cell',{name:'5,645',exact:true})).toBeVisible();
  await expect(findings(page)).toContainText('2 records in view');
  await jurisdiction(page).selectOption('FR');
  await hashIs(page,'#/trade?country=FR');
  await expect(jurisdiction(page)).toHaveValue('FR');
  await expect(panel.getByRole('status')).toContainText('Choose All in this release or United States');
  await expect(table).toHaveCount(0);
  await page.goBack();
  await hashIs(page,'#/trade?country=US');
  await expect(jurisdiction(page)).toHaveValue('US');
  await expect(table).toBeVisible();

  const link=findings(page).locator('a[data-finding-opener="finding:fda-refusal-line-ca5a98fe036e92e7ea23"]');
  await expect(link).toBeVisible();
  await link.focus();
  await link.press('Enter');
  await hashIs(page,'#/trade?country=US&record=fda-refusal-line-ca5a98fe036e92e7ea23');
  await expect(page.getByRole('article',{name:'Tcoag Ireland Limited',exact:true})).toBeFocused();
  await expect(panel.getByRole('status')).toContainText('Close the selected finding');
  await expect(table).toHaveCount(0);
  await page.goBack();
  await hashIs(page,'#/trade?country=US');
  await expect(link).toBeFocused();
  await expect(jurisdiction(page)).toHaveValue('US');
  await expect(search(page)).toHaveValue('');
  await expect(table).toBeVisible();

  await search(page).fill('medical equipment');
  await search(page).press('Enter');
  await hashIs(page,'#/trade?q=medical+equipment&country=US');
  await expect(search(page)).toHaveValue('medical equipment');
  await expect(jurisdiction(page)).toHaveValue('US');
  await expect(panel.getByRole('status')).toContainText('Clear the published evidence search');
  await expect(table).toHaveCount(0);
  await expect(findings(page)).not.toContainText('5,645');
  await page.goBack();
  await hashIs(page,'#/trade?country=US');
  await expect(search(page)).toHaveValue('');
  await expect(jurisdiction(page)).toHaveValue('US');
  await expect(table).toBeVisible();

  const audit=panel.locator('summary');
  await audit.focus();
  await audit.press('Enter');
  await expect(audit).toBeFocused();
  await expect(panel.getByRole('link',{name:'Open original workbook ZIP (new tab)',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const evidence=page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:/Evidence library/});
  await evidence.focus();
  await evidence.press('Enter');
  await hashIs(page,'#/evidence?country=US');
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole('region',{name:'Public sources in view',exact:true})).not.toContainText('FT900');
  await page.goBack();
  await hashIs(page,'#/trade?country=US');
  await expect(jurisdiction(page)).toHaveValue('US');
  await expect(table).toBeVisible();
  expect(requests).toHaveLength(loaded);
  expect(external).toEqual([]);
});
