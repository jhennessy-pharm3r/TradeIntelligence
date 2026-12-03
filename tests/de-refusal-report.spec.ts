import {expect,test,type BrowserContext,type Locator,type Page} from '@playwright/test';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';

const base='#/trade?q=Tcoag&country=US';
const selected=base+'&refusalReport=DE';
const earlier=selected+'&refusalPeriod=2014-2018';
const oldScope='FDA legacy report: two manufacturer identities checked';
const region=(page:Page)=>page.getByRole('region',{name:'Germany-selected FDA refusal report',exact:true});
const open=(page:Page)=>region(page).getByRole('link',{name:'Open Germany refusal report evidence',exact:true});
const hash=(page:Page,wanted:string)=>expect.poll(()=>new URL(page.url()).hash).toBe(wanted);
const field=(container:Locator,label:string)=>container.getByText(label,{exact:true}).and(container.locator('dt')).locator('xpath=following-sibling::dd[1]');
const table=(page:Page)=>region(page).getByRole('table',{name:'Germany-selected FDA report coverage by calendar year'});
async function guard(context:BrowserContext){
  const local:string[]=[],external:string[]=[];
  await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin==='http://127.0.0.1:4173'){local.push(u.pathname);return route.continue();}
    external.push(u.href);
    return route.abort();
  });
  return ()=>({local:local.length,external:[...external]});
}
async function changeAddress(page:Page,path:string){
  await page.evaluate(h=>{location.hash=h;},path);
  await hash(page,path);
}

for(const width of [1440,320]){
  test(`${width}px Germany-selected Trade report opens and returns offline in the original evidence context`,async({page,context},testInfo)=>{
    const calls=await guard(context);
    await page.setViewportSize({width,height:880});
    await page.goto('/'+base);
    const section=region(page);
    await expect(open(page)).toHaveAttribute('href',selected);
    await expect(table(page)).toHaveCount(0);
    await expect(page.getByRole('heading',{name:oldScope,exact:true})).toBeVisible();
    await expect(page.getByText(/4 of 6 attempted archive groups replayed/)).toBeVisible();
    await expect(page.getByText(/128 of 130 archive months have a whole-archive hash reported by ImportDemo/)).toBeVisible();
    await expect(page.getByText(/0 canonical Shipment Details lines admitted/)).toBeVisible();
    await expect(page.getByText(/checked 4 original ZIPs and 379 selected field locators directly/)).toBeVisible();
    const canonical=page.locator('a[data-finding-opener="finding:fda-refusal-line-ca5a98fe036e92e7ea23"]');
    await expect(canonical).toHaveAttribute('href',base+'&record=fda-refusal-line-ca5a98fe036e92e7ea23');
    const loaded=calls();
    await context.setOffline(true);
    await open(page).press('Enter');
    await hash(page,selected);
    await expect(section.getByRole('heading')).toBeFocused();
    await expect(page.getByLabel('Search published evidence')).toHaveValue('Tcoag');
    await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('US');
    await expect(page.getByRole('heading',{name:oldScope,exact:true})).toBeVisible();
    await expect(canonical).toHaveAttribute('href',base+'&record=fda-refusal-line-ca5a98fe036e92e7ea23');
    await expect(field(section,'Calendar months reconciled')).toHaveText('60 of 60');
    await expect(field(section,'Report refusal lines screened')).toHaveText('1,752');
    await expect(field(section,'Exact reported manufacturer FEI and name screened')).toHaveText('3003943960 · TCOAG DEUTSCHLAND GMBH');
    await expect(field(section,'Exact match in the checked lines')).toHaveText('No exact match');
    await expect(field(section,'Report captured').locator('time')).toHaveAttribute('datetime','2026-12-02');
    await expect(section).toContainText('January 2019 through December 2023');
    await expect(section).toContainText('does not prove zero company-wide refusals');
    await expect(section).toContainText('not shipments or a denominator for a refusal rate');
    await expect(section).toContainText('Import_Refusal_2019-2023.zip returned HTTP 404 with HTML');
    await expect(section).toContainText('All 42 Germany-selected lines matched');
    await expect(section).toContainText('January 2024');
    await expect(table(page).getByRole('row')).toHaveCount(6);
    for(const [year,lines] of [[2019,288],[2020,369],[2021,377],[2022,374],[2023,344]]){
      const row=table(page).getByRole('row').filter({has:page.getByRole('rowheader',{name:String(year),exact:true})});
      await expect(row.getByRole('cell')).toHaveText(['12',String(lines)]);
    }
    const audit=section.getByText('Source fingerprints and optional FDA audit links',{exact:true});
    await audit.press('Enter');
    await expect(audit).toBeFocused();
    await expect(field(section,'Control ZIP member and CRC32')).toHaveText('REFUSAL_ENTRY_2024-Oct2026.csv · 87d108f3');
    await expect(field(section,'Reviewed control ZIP SHA-256')).toHaveText('3600b9473c27352272a1abb58593331681cda5f3bf6260fdd5438212e33b164a');
    await expect(section.locator('a[target="_blank"]')).toHaveCount(2);
    await expect(section.getByRole('link',{name:'Open FDA public report selector (new tab)'})).toHaveAttribute('href','https://www.accessdata.fda.gov/scripts/ImportRefusals/index.cfm?action=facades.intro');
    await expect(section.getByRole('link',{name:'Open official FDA control archive URL (new tab)'})).toHaveAttribute('href','https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2024-present.zip');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const screenshot=testInfo.outputPath('germany-refusal-report-'+width+'px.png');
    await section.screenshot({path:screenshot,animations:'disabled'});
    await testInfo.attach('Germany legacy report '+width+'px',{path:screenshot,contentType:'image/png'});
    await page.goBack();
    await hash(page,base);
    await expect(open(page)).toBeFocused();
    await expect(table(page)).toHaveCount(0);
    await expect(page.getByLabel('Search published evidence')).toHaveValue('Tcoag');
    await page.goForward();
    await hash(page,selected);
    await expect(section.getByRole('heading')).toBeFocused();
    await expect(table(page)).toBeVisible();
    expect(calls()).toEqual(loaded);
    expect(context.pages()).toHaveLength(1);
  });

  test(`${width}px exact direct report link and wrong selector, jurisdiction, record or page fail closed`,async({page,context})=>{
    const calls=await guard(context);
    await page.setViewportSize({width,height:880});
    await page.goto('/'+selected);
    await expect(table(page)).toBeVisible();
    await expect(region(page).getByRole('heading')).toBeFocused();
    const loaded=calls();
    await context.setOffline(true);
    for(const path of [base+'&refusalReport=FR',selected+'&refusalReport=DE',
      base+'&refusalPeriod=2014-2018',selected+'&refusalPeriod=unreviewed',
      earlier+'&refusalPeriod=2014-2018',selected+'&refusalPeriod=',
    ]){
      await changeAddress(page,path);
      await expect(region(page).getByRole('status')).toHaveText('No checked refusal report matches this link. No figures are shown.');
      await expect(table(page)).toHaveCount(0);
    }
    for(const path of [
      '#/trade?country=DE&refusalReport=DE&refusalPeriod=2014-2018',
      selected+'&record=fda-refusal-line-ca5a98fe036e92e7ea23',
      '#/organization?country=US&refusalReport=DE&refusalPeriod=2014-2018',
      '#/evidence?q=Tcoag&country=US&refusalReport=DE&refusalPeriod=2014-2018',
    ]){
      await changeAddress(page,path);
      await expect(region(page)).toHaveCount(0);
    }
    await expect(page.getByRole('button',{name:/Download CSV/})).toBeVisible();
    await expect(page.getByRole('button',{name:/Download JSON/})).toBeVisible();
    expect(calls()).toEqual(loaded);
    expect(context.pages()).toHaveLength(1);
  });

  test(`${width}px Germany period link preserves exact cohorts, filters and keyboard Back/Forward offline`,async({page,context},testInfo)=>{
    const calls=await guard(context);
    await page.setViewportSize({width,height:880});
    await page.goto('/'+base);
    const section=region(page);
    const heading=section.getByRole('heading');
    const nav=section.getByRole('navigation',{name:'Germany report period',exact:true});
    const old=nav.getByRole('link',{name:'2014–2018',exact:true});
    const recent=nav.getByRole('link',{name:'2019–2023',exact:true});
    const filters=async()=>{
      await expect(page.getByLabel('Search published evidence')).toHaveValue('Tcoag');
      await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('US');
    };
    const verifyEarlier=async()=>{
      await expect(old).toHaveAttribute('aria-current','page');
      await expect(recent).not.toHaveAttribute('aria-current','page');
      await expect(heading).toBeFocused();
      await expect(section).toContainText('Selected report period: 2014–2018.');
      await expect(section).toContainText('January 2014 through December 2018');
      await expect(field(section,'Calendar months reconciled')).toHaveText('60 of 60');
      await expect(field(section,'Report refusal lines screened')).toHaveText('2,360');
      await expect(field(section,'Exact match in the checked lines')).toHaveText('No exact match');
      await expect(field(section,'Exact reported manufacturer FEI and name screened')).toHaveText('3003943960 · TCOAG DEUTSCHLAND GMBH');
      await expect(field(section,'Report captured').locator('time')).toHaveAttribute('datetime','2026-12-02');
      await expect(section).toContainText('Import_Refusal_2014-2018.zip returned HTTP 404 with HTML');
      await expect(section).toContainText('Separate original-file control: December 2013.');
      await expect(section).toContainText('All 44 Germany-selected lines matched');
      await expect(section).not.toContainText(/1,752|4,112|January 2024|Import_Refusal_2019-2023\.zip/);
      await expect(table(page).getByRole('row')).toHaveCount(6);
      for(const [year,lines] of [[2014,526],[2015,498],[2016,497],[2017,570],[2018,269]]){
        const row=table(page).getByRole('row').filter({has:page.getByRole('rowheader',{name:String(year),exact:true})});
        await expect(row.getByRole('cell')).toHaveText(['12',String(lines)]);
      }
      await filters();
    };
    await expect(open(page)).toBeVisible();
    const loaded=calls();
    await context.setOffline(true);
    await open(page).press('Enter');
    await hash(page,selected);
    await expect(recent).toHaveAttribute('aria-current','page');
    await expect(old).toHaveAttribute('href',earlier);
    await old.press('Enter');
    await hash(page,earlier);
    await verifyEarlier();
    const audit=section.getByText('Source fingerprints and optional FDA audit links',{exact:true});
    await audit.press('Enter');
    await expect(field(section,'Control ZIP member and CRC32')).toHaveText('REFUSAL_ENTRY_2011_2013.csv · 251dadc5');
    await expect(field(section,'Reviewed control ZIP SHA-256')).toHaveText('5fa927c5e8702772b4584495c75685081f58175697f705e49e90539a01f05638');
    await expect(section.getByRole('link',{name:'Open official FDA control archive URL (new tab)'})).toHaveAttribute('href','https://www.accessdata.fda.gov/scripts/importrefusals/downloads/Import_Refusal_2011-2013.zip');
    const screenshot=testInfo.outputPath('germany-refusal-report-2014-18-'+width+'px.png');
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await section.screenshot({path:screenshot,animations:'disabled'});
    await testInfo.attach('Germany 2014–2018 legacy report '+width+'px',{path:screenshot,contentType:'image/png'});
    await page.goBack();
    await hash(page,selected);
    await expect(heading).toBeFocused();
    await expect(recent).toHaveAttribute('aria-current','page');
    await expect(field(section,'Report refusal lines screened')).toHaveText('1,752');
    await expect(section).toContainText('Import_Refusal_2019-2023.zip returned HTTP 404 with HTML');
    await expect(section).toContainText('Separate original-file control: January 2024.');
    await expect(section).not.toContainText(/2,360|4,112|December 2013|Import_Refusal_2014-2018\.zip/);
    await filters();
    await page.goBack();
    await hash(page,base);
    await expect(open(page)).toBeFocused();
    await page.goForward();
    await hash(page,selected);
    await page.goForward();
    await hash(page,earlier);
    await verifyEarlier();
    await expect(page.getByRole('heading',{name:oldScope,exact:true})).toBeVisible();
    expect(calls()).toEqual(loaded);
    expect(context.pages()).toHaveLength(1);
  });

  test(`${width}px bookmarked earlier Germany period opens directly only in its Trade scope`,async({page,context})=>{
    const calls=await guard(context);
    await page.setViewportSize({width,height:880});
    await page.goto('/'+earlier);
    const section=region(page);
    await expect(section.getByRole('heading')).toBeFocused();
    await expect(field(section,'Report refusal lines screened')).toHaveText('2,360');
    const loaded=calls();
    await context.setOffline(true);
    await section.getByRole('link',{name:'Back to Trade evidence',exact:true}).press('Enter');
    await hash(page,base);
    await expect(table(page)).toHaveCount(0);
    await page.goBack();
    await hash(page,earlier);
    await expect(section.getByRole('heading')).toBeFocused();
    await expect(field(section,'Report refusal lines screened')).toHaveText('2,360');
    await changeAddress(page,'#/evidence?q=Tcoag&country=US&refusalReport=DE&refusalPeriod=2014-2018');
    await expect(region(page)).toHaveCount(0);
    await expect(page.getByRole('button',{name:/Download CSV/})).toBeVisible();
    await expect(page.getByRole('button',{name:/Download JSON/})).toBeVisible();
    expect(calls()).toEqual(loaded);
    expect(context.pages()).toHaveLength(1);
  });
}

test('production JS includes minimal readout but not the full report receipt, monthly hashes, or raw report plumbing',()=>{
  const js=readdirSync('dist',{recursive:true}).filter(path=>String(path).endsWith('.js'))
    .map(path=>readFileSync(join('dist',String(path)),'utf8')).join('\n');
  expect(js).toContain('Import_Refusal_2019-2023.zip');
  expect(js).toContain('Import_Refusal_2014-2018.zip');
  for(const marker of ['report_bins','same_fei_different_name','facades.getCountryProductList','scoped_exact_report_line_matches',
    '1d5606e377ddee30de3a58469b98e368d80cbcf2320761ac7c3425ea66225c21','g-de-legacy-refusals/receipt.json',
    '5a7d2c525c3477968102670a0423ef68d73fdace1d438c9f68ee5cf449092ea1','g-de-legacy-refusals-2014-18/receipt.json']){
    expect(js).not.toContain(marker);
  }
});
