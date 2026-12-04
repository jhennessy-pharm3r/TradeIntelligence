import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
test('reviewed upstream historical activity is separate from canonical refusal records',async({page})=>{
 await page.goto('/#/trade');
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 await expect(h).toContainText('13,239');await expect(h).toContainText('2,257');
 await h.getByRole('combobox',{name:'Reported origin',exact:true}).selectOption('FR');
 await expect(page).toHaveURL(/at-stago-history-origin=FR/);
 await expect(h.locator('.history-table tbody tr').first()).toContainText('France');
 await h.getByRole('button',{name:'Reset historical filters'}).click();await expect(h).toContainText('13,239');
 await h.getByText('Source coverage and duplicate reconciliation').click();await expect(h).toContainText('15,461');await expect(h).toContainText('2026-11');
});

for(const width of [320,1440])test('exact historical FEI link navigates both directions without asserting a site '+width,async({page,context})=>{await page.setViewportSize({width,height:900});await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());const fei='2245451';await page.goto('/#/organization?country=US&record=fda-facility-'+fei);const panel=page.getByRole('region',{name:'Historical FDA trade observations'});await expect(panel).toContainText('57 FDA line observations');await panel.getByRole('link',{name:/Explore historical FDA activity/}).press('Enter');await expect(page).toHaveURL(/at-stago-history-fei=2245451/);const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});await expect(h.getByLabel('Reported manufacturer FEI',{exact:true})).toHaveValue(fei);await expect(h).toContainText('57');const opener=h.getByRole('region',{name:'Selected FEI source links'}).getByRole('link',{name:'Open FDA facility record ↗'});await opener.press('Enter');await expect(panel).toBeVisible();await page.goBack();await expect(opener).toBeFocused();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);await h.getByLabel('Reported manufacturer FEI',{exact:true}).selectOption('3005261996');const links=h.getByRole('region',{name:'Selected FEI source links'});await expect(links).toContainText('No exact reader in the checked weekly FEI cohort');await expect(links.getByRole('link')).toHaveCount(0);});

for(const width of [320,1440])test('manufacturer archive coverage, scoped zero and missing-date links remain distinct '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const exact='/#/trade?at-stago-history-fei=2245451';
 await page.goto(exact+'&at-stago-history-month=2026-11');
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 const status=h.getByRole('status',{name:'Selected archive coverage'});
 const month=h.getByRole('combobox',{name:'Source archive month',exact:true});
 const year=h.getByRole('combobox',{name:'Source archive year',exact:true});
 const download=h.getByRole('button',{name:'Export filtered aggregate CSV'});
 const total=h.locator('.history-metrics > div').first().locator('strong');
 await expect(month).toHaveValue('2026-11');
 await expect(month.locator('option:checked')).toHaveText('2026-11 · Not covered');
 await expect(status).toContainText('Archive not covered');
 await expect(status).toContainText('unknown, not zero');
 await expect(total).toHaveText('Unknown');
 await expect(h.locator('.history-metrics strong')).toHaveText(['Unknown','Unknown','Unknown','Unknown']);
 await expect(download).toBeDisabled();
 await expect(h.locator('.history-chart,.history-rank-grid,.history-pager')).toHaveCount(0);
 await expect(h.getByRole('link',{name:'Open FDA facility record ↗'})).toHaveAttribute('href','#/organization?country=US&record=fda-facility-2245451');
 await year.selectOption('2021');
 await expect(month).toHaveValue('');
 await expect(status).toContainText('11 of 12 publisher-listed months');
 await expect(status).toContainText('1 month remains unknown');
 await month.selectOption('2021-07');
 await expect(page).toHaveURL(/at-stago-history-year=2021.*at-stago-history-month=2021-07/);
 await expect(status).toContainText('Archive not covered');
 await expect(total).toHaveText('Unknown');
 await page.goBack();
 await expect(month).toHaveValue('');
 await expect(status).toContainText('11 of 12 publisher-listed months');
 await page.goBack();
 await expect(month).toHaveValue('2026-11');
 await expect(download).toBeDisabled();
 await month.selectOption('2016-02');
 await expect(status).toContainText('No matching observations in reviewed archives');
 await expect(status).toContainText('not to physical shipments, company or importer activity');
 await expect(total).toHaveText('0');
 await expect(download).toBeEnabled();
 const emptyCsv=page.waitForEvent('download');
 await download.click();
 const csv=readFileSync((await(await emptyCsv).path())!,'utf8').trimEnd().split('\r\n');
 expect(csv).toEqual(['archive_month,reported_manufacturer_fei,reported_origin,fda_product_code,fda_disposition,archive_line_observations,evidence_tier,upstream_commit']);
 await month.selectOption('2016-01');
 await expect(status).toContainText('Observed in reviewed archives');
 await expect(total).toHaveText('7');
 await expect(h.locator('.history-chart button').filter({hasText:'2015'})).toHaveCount(0);
 await expect(h.locator('.history-chart button').filter({hasText:'2026'})).toContainText('Not selected');
 await h.getByRole('button',{name:'Reset historical filters'}).click();
 await expect(page).toHaveURL(/#\/trade$/);
 await expect(total).toHaveText('13,239');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
test('an unsupported archive deep link cannot show all-period manufacturer totals',async({page})=>{
 await page.goto('/#/trade?at-stago-history-fei=2245451&at-stago-history-month=2027-01');
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 await expect(h.getByRole('combobox',{name:'Source archive month',exact:true})).toHaveValue('2027-01');
 await expect(h.getByRole('status',{name:'Selected archive coverage'})).toContainText('No matching publisher-listed period');
 await expect(h.getByRole('button',{name:'Export filtered aggregate CSV'})).toBeDisabled();
 await expect(h.locator('.history-metrics > div').first().locator('strong')).toHaveText('Unknown');
});

for(const follow of ['jurisdiction','geography'])test('unrelated '+follow+' navigation cannot broaden a duplicate historical archive period',async({page,context})=>{
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await page.goto('/#/trade?at-stago-history-month=2027-01&at-stago-history-month=');
 const initial=page.url();
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 const checkHeld=async()=>{
  await expect(h.getByRole('status',{name:'Selected archive coverage'})).toContainText('No matching publisher-listed period');
  await expect(h.locator('.history-metrics > div').first().locator('strong')).toHaveText('Unknown');
  await expect(h.getByRole('button',{name:'Export filtered aggregate CSV'})).toBeDisabled();
  expect(new URLSearchParams(new URL(page.url()).hash.split('?')[1]).getAll('at-stago-history-month')).toEqual(['2027-01','']);
 };
 await checkHeld();
 if(follow==='jurisdiction'){
  await page.getByRole('search').getByLabel('Evidence jurisdiction').selectOption('US');
  await expect(page).toHaveURL(/country=US/);
 }else{
  const atlas=page.getByRole('region',{name:'Global evidence atlas'});
  await atlas.getByRole('group',{name:'Atlas country selection'}).getByRole('button',{name:'United States',exact:true}).press('Enter');
  await expect(page).toHaveURL(/geo=US/);
 }
 await checkHeld();
 const next=page.url();
 await page.goBack();
 await expect(page).toHaveURL(initial);
 await checkHeld();
 await page.goForward();
 await expect(page).toHaveURL(next);
 await checkHeld();
});

test('archive overlap explanation stays separate from the selected counts and CSV',async({page,context})=>{
 const outbound:string[]=[];
 await page.setViewportSize({width:320,height:900});
 await context.route('**/*',r=>{
  if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
  outbound.push(r.request().url());return r.abort();
 });
 await page.goto('/#/trade?at-stago-history-fei=3003565434&at-stago-history-month=2024-10');
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 const total=h.locator('.history-metrics > div').first().locator('strong');
 await expect(total).toHaveText('97');
 await context.setOffline(true);
 await h.getByText('Source coverage and duplicate reconciliation',{exact:true}).press('Space');
 await expect(h.getByText('three views of the same archive observations',{exact:false})).toBeVisible();
 await expect(h.getByText('filtered totals and CSVs keep the reported archive counts',{exact:false})).toBeVisible();
 await expect(h.getByText('Original-byte independent replay remains outstanding',{exact:false})).toBeVisible();
 await expect(h.getByRole('link',{name:'See the aggregate check and its limits'})).toHaveAttribute('href',
  'https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/263706a6f0290810547e0d3d5d1ae6bdf809e551/lanes/c03-archive-marginal-overlap/README.md');
 await expect(total).toHaveText('97');
 await h.getByLabel('Source archive month',{exact:true}).selectOption('2024-11');
 await expect(total).toHaveText('78');
 await expect(h.getByLabel('Reported manufacturer FEI',{exact:true})).toHaveValue('3003565434');
 const download=page.waitForEvent('download');
 await h.getByRole('button',{name:'Export filtered aggregate CSV'}).click();
 const [, ...rows]=readFileSync((await(await download).path())!,'utf8').trimEnd().split('\r\n');
 expect(rows).toHaveLength(23);
 expect(rows.every(row=>row.startsWith('"2024-11","3003565434",'))).toBe(true);
 const weights=rows.map(row=>Number(row.match(/,"(\d+)","reviewed-upstream","[a-f0-9]{40}"$/)?.[1]));
 expect(weights.reduce((count,row)=>count+row,0)).toBe(78);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 expect(outbound).toEqual([]);
});

for(const width of [320,1440])test('unsupported archive selectors block broad counts and CSV until explicitly corrected '+width,async({page,context},testInfo)=>{
 await page.setViewportSize({width,height:900});
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const date='at-stago-history-month=2024-10';
 const field='at-stago-history-fei';
 const invalid='/#/trade?'+date+'&'+field+'=&'+field+'=3003565434';
 const valid='/#/trade?'+date+'&'+field+'=3003565434';
 await page.goto(invalid);
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 const status=h.getByRole('status',{name:'Selected archive coverage'});
 const input=h.getByLabel('Reported manufacturer FEI',{exact:true});
 const download=h.getByRole('button',{name:'Export filtered aggregate CSV'});
 const total=h.locator('.history-metrics > div').first().locator('strong');
 const checkBlocked=async()=>{
  await expect(input).toHaveValue('unlisted');
  await expect(input).toHaveAttribute('aria-invalid','true');
  await expect(status).toContainText('Requested filter is not supported');
  await expect(status).toContainText('This is not a reviewed zero');
  await expect(total).toHaveText('Unknown');
  await expect(download).toBeDisabled();
  await expect(h.locator('.history-chart,.history-pager')).toHaveCount(0);
 };
 await checkBlocked();
 await expect(h.getByLabel('Source archive month',{exact:true})).toHaveValue('2024-10');
 await expect(h.getByLabel('Reported origin',{exact:true})).toHaveValue('');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await status.scrollIntoViewIfNeeded();
 await page.screenshot({path:testInfo.outputPath('unsupported-archive-filter.png')});
 await page.getByRole('search').getByLabel('Evidence jurisdiction').selectOption('US');
 const dashboardUrl=page.url();
 expect(new URLSearchParams(new URL(dashboardUrl).hash.split('?')[1]).getAll(field)).toEqual(['','3003565434']);
 await checkBlocked();
 await page.goBack();
 await expect(page).toHaveURL(invalid);
 await checkBlocked();
 await page.goForward();
 await expect(page).toHaveURL(dashboardUrl);
 await checkBlocked();
 await input.selectOption('3003565434');
 const corrected=page.url();
 expect(new URLSearchParams(new URL(corrected).hash.split('?')[1]).getAll(field)).toEqual(['3003565434']);
 await expect(status).toContainText('Observed in reviewed archives');
 await expect(input).not.toHaveAttribute('aria-invalid','true');
 await expect(total).toHaveText('97');
 const exactExport=page.waitForEvent('download');
 await download.click();
 const [, ...csv]=readFileSync((await(await exactExport).path())!,'utf8').trimEnd().split('\r\n');
 expect(csv).toHaveLength(20);
 expect(csv.every(row=>row.startsWith('"2024-10","3003565434",'))).toBe(true);
 expect(csv.reduce((n,row)=>n+Number(row.match(/,"(\d+)","reviewed-upstream","[a-f0-9]{40}"$/)?.[1]),0)).toBe(97);
 await page.goBack();
 await checkBlocked();
 await page.goForward();
 await expect(total).toHaveText('97');
 await page.goto(valid+'&'+field+'=3003565434');
 await expect(total).toHaveText('97');
 await page.goto('/#/trade?at-stago-history-fei=9999999999&at-stago-history-month=2016-02');
 await checkBlocked();
 await input.selectOption('2245451');
 await expect(status).toContainText('No matching observations in reviewed archives');
 await expect(total).toHaveText('0');
 const emptyExport=page.waitForEvent('download');
 await download.click();
 expect(readFileSync((await(await emptyExport).path())!,'utf8').trimEnd().split('\r\n')).toHaveLength(1);
});

test('unsupported origin, code and disposition remain explicit instead of showing an all-dimension export',async({page,context})=>{
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const invalidValues=[['origin','Reported origin','ZZ'],['code','FDA commodity code','not-reviewed'],
                     ['disposition','FDA disposition','not-reviewed']];
 for(const [field,label,value] of invalidValues){
  await page.goto('/#/trade?at-stago-history-month=2024-10&at-stago-history-'+field+'='+value);
  const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
  await expect(h.getByLabel(label,{exact:true})).toHaveValue('unlisted');
  await expect(h.getByRole('status',{name:'Selected archive coverage'})).toContainText('This is not a reviewed zero');
  await expect(h.getByRole('button',{name:'Export filtered aggregate CSV'})).toBeDisabled();
  await h.getByRole('button',{name:'Reset historical filters'}).click();
  await expect(h.locator('.history-metrics > div').first().locator('strong')).toHaveText('13,239');
 }
});

for(const width of [320,1440])test('self-contained archive JSON distinguishes reviewed zero from partial zero without changing CSV '+width,async({page,context},testInfo)=>{
 await page.setViewportSize({width,height:900});
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 const status=h.getByRole('status',{name:'Selected archive coverage'});
 const csv=h.getByRole('button',{name:'Export filtered aggregate CSV (rows only)',exact:true});
 const receipt=h.getByRole('button',{name:'Export rows and coverage (JSON)',exact:true});
 const group=h.getByRole('group',{name:'Historical archive downloads'});
 const download=async(button:typeof receipt,filename:string)=>{
  const event=page.waitForEvent('download');
  await button.click();
  const item=await event;
  expect(item.suggestedFilename()).toBe(filename);
  return readFileSync((await item.path())!,'utf8');
 };
 const json=async()=>JSON.parse(await download(receipt,'stago-upstream-fda-aggregate-with-coverage.json'));
 const open=(filter:string)=>page.goto('/#/trade?at-stago-history-fei=3005261996&'+filter);
 const csvName='stago-upstream-fda-aggregate.csv';
 await open('at-stago-history-year=2021');
 await expect(status).toContainText('11 of 12 publisher-listed months');
 await expect(status).toContainText('1 month remains unknown');
 await group.scrollIntoViewIfNeeded();
 await group.screenshot({path:testInfo.outputPath('archive-export-options.png')});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 const yearCsv=await download(csv,csvName);
 const partial=await json();
 expect(partial.status).toBe('zero-in-reviewed-selection');
 expect(partial.selected_filters.archive_year).toBe('2021');
 expect(partial.coverage.listed_months).toHaveLength(12);
 expect(partial.coverage.reviewed_months).toHaveLength(11);
 expect(partial.coverage.unknown_months).toEqual(['2021-07']);
 expect(partial.grouped_row_count).toBe(0);
 expect(partial.archive_line_observations).toBe(0);
 expect(partial.rows).toEqual([]);
 await open('at-stago-history-month=2021-06');
 const monthCsv=await download(csv,csvName);
 expect(monthCsv).toBe(yearCsv);
 expect(monthCsv.trimEnd().split('\r\n')).toHaveLength(1);
 const full=await json();
 expect(full.status).toBe('zero-in-reviewed-selection');
 expect(full.selected_filters.archive_month).toBe('2021-06');
 expect(full.coverage).toEqual({listed_months:['2021-06'],reviewed_months:['2021-06'],unknown_months:[]});
 expect(full.rows).toEqual([]);
 for(const filters of ['at-stago-history-month=2021-07','at-stago-history-month=2027-01',
                       'at-stago-history-origin=unsupported','at-stago-history-fei=2245451']){
  await open(filters);
  await expect(csv).toBeDisabled();
  await expect(receipt).toBeDisabled();
 }
 await h.getByLabel('Reported manufacturer FEI',{exact:true}).selectOption('2245451');
 const corrected=await json();
 expect(corrected.archive_line_observations).toBe(57);
 expect(corrected.grouped_row_count).toBe(25);
 await page.goto('/#/trade?at-stago-history-year=2021');
 const observed=await json();
 expect(observed.status).toBe('observed');
 expect(observed.coverage.unknown_months).toEqual(['2021-07']);
 expect(observed.grouped_row_count).toBe(345);
 expect(observed.rows).toHaveLength(345);
 expect(observed.rows.reduce((n:number,row:{archive_line_observations:number})=>n+row.archive_line_observations,0)).toBe(1128);
 expect(observed.archive_line_observations).toBe(1128);
});

for(const width of [320,1440])test('refusal drill-through and Close keep the exact sibling archive export scoped '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const selection='at-stago-history-month=2021-06&at-stago-history-origin=DE';
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 const status=h.getByRole('status',{name:'Selected archive coverage'});
 const exportJson=h.getByRole('button',{name:'Export rows and coverage (JSON)'});
 const exportCsv=h.getByRole('button',{name:'Export filtered aggregate CSV (rows only)'});
 const refusal=page.getByRole('region',{name:'Published FDA refusal records'});
 const refusalLinks=refusal.getByRole('link',{name:'Open refusal evidence'});
 const detail=refusalLinks.first();
 const close=page.getByRole('link',{name:'Close detail',exact:true});
 const getScope=(url:string,key:string)=>new URLSearchParams(url.split('?')[1]).getAll('at-stago-history-'+key);
 const readJson=async()=>{
  const event=page.waitForEvent('download');await exportJson.click();
  return JSON.parse(readFileSync((await(await event).path())!,'utf8'));
 };
 const checkZero=async()=>{
  await expect(status).toContainText('1 of 1 publisher-listed months');
  await expect(h.locator('.history-metrics > div').first().locator('strong')).toHaveText('0');
  const data=await readJson();
  expect(data.status).toBe('zero-in-reviewed-selection');
  expect(data.selected_filters.archive_month).toBe('2021-06');
  expect(data.selected_filters.reported_origin).toBe('DE');
  expect(data.coverage).toEqual({listed_months:['2021-06'],reviewed_months:['2021-06'],unknown_months:[]});
  expect(data.rows).toEqual([]);
  return data;
 };
 const initial='/#/trade?country=US&'+selection+'&at-stago-history-unrecognized=ignored&at-unrelated=ignored';
 await page.goto(initial);
 await expect(refusalLinks).toHaveCount(2);
 const before=await checkZero();
 const href=(await detail.getAttribute('href'))!;
 expect(getScope(href,'month')).toEqual(['2021-06']);
 expect(getScope(href,'origin')).toEqual(['DE']);
 expect(href).not.toContain('unrecognized');
 expect(href).not.toContain('at-unrelated');
 await detail.press('Enter');
 await expect(close).toBeVisible();
 expect(getScope(page.url(),'month')).toEqual(['2021-06']);
 expect(getScope(page.url(),'origin')).toEqual(['DE']);
 await page.goBack();
 await expect(page).toHaveURL(initial);
 await expect(detail).toBeFocused();
 await page.goForward();
 await expect(close).toBeVisible();
 await close.press('Enter');
 await expect(refusalLinks).toHaveCount(2);
 expect(await checkZero()).toEqual(before);

 await page.goto('/#/trade?country=US&'+selection+'&at-stago-history-origin=');
 await expect(status).toContainText('Requested filter is not supported');
 await expect(refusalLinks).toHaveCount(2);
 expect(getScope((await detail.getAttribute('href'))!,'origin')).toEqual(['DE','']);
 await detail.press('Enter');
 await expect(close).toBeVisible();
 expect(getScope(page.url(),'origin')).toEqual(['DE','']);
 await close.press('Enter');
 expect(getScope(page.url(),'origin')).toEqual(['DE','']);
 await expect(status).toContainText('not a reviewed zero');
 await expect(exportJson).toBeDisabled();
 await expect(exportCsv).toBeDisabled();

 // A literal question mark inside a value must not truncate its suffix or
 // drop the competing value when the detail link serializes this state.
 const malformed='/#/trade?country=US&at-stago-history-month=2021-06&at-stago-history-origin=US?bogus&at-stago-history-origin=FR';
 await page.goto(malformed);
 await expect(status).toContainText('not a reviewed zero');
 expect(getScope((await detail.getAttribute('href'))!,'origin')).toEqual(['US?bogus','FR']);
 await detail.press('Enter');
 await expect(close).toBeVisible();
 expect(getScope(page.url(),'origin')).toEqual(['US?bogus','FR']);
 await page.goBack();
 await expect(page).toHaveURL(malformed);
 await expect(exportJson).toBeDisabled();
 await page.goForward();
 await expect(close).toBeVisible();
 await close.press('Enter');
 expect(getScope(page.url(),'origin')).toEqual(['US?bogus','FR']);
 await expect(status).toContainText('not a reviewed zero');
 await expect(exportJson).toBeDisabled();
 await expect(exportCsv).toBeDisabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

for(const width of [320,1440])test('source coverage table reconciles listed and covered months without hiding unknowns '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await page.goto('/#/trade');
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 const summary=h.getByText('Source coverage and duplicate reconciliation',{exact:true});
 await summary.press('Space');
 const table=h.getByRole('table',{name:'Coverage by FDA archive month'});
 const rows=table.locator('tbody tr');
 const unknown=table.getByText('Unknown — not covered',{exact:true});
 await expect(rows).toHaveCount(131);
 const monthHead=table.getByRole('rowheader',{name:'2016-01',exact:true});
 await expect(monthHead).toHaveCSS('position',width===320?'sticky':'static');
 await expect(monthHead).toHaveCSS('top','auto');
 await expect(table.getByRole('columnheader',{name:'Archive',exact:true})).toHaveCSS('position','sticky');
 await expect(table.getByText('Reviewed upstream',{exact:true})).toHaveCount(128);
 await expect(unknown).toHaveCount(3);
 for(const month of ['2021-07','2025-03','2026-11']){
  const row=table.getByRole('row').filter({has:page.getByRole('rowheader',{name:month,exact:true})});
  await expect(row.getByRole('cell')).toHaveText(['Unknown — not covered','Unknown','Unknown','Unknown']);
 }
 const y=h.getByRole('combobox',{name:'Source archive year',exact:true});
 await y.selectOption('2021');
 await expect(rows).toHaveCount(12);
 await expect(unknown).toHaveCount(1);
 await h.getByRole('combobox',{name:'Reported origin',exact:true}).selectOption('FR');
 await expect(rows).toHaveCount(12);
 const m=h.getByRole('combobox',{name:'Source archive month',exact:true});
 await m.selectOption('2021-07');
 await expect(rows).toHaveCount(1);
 await expect(unknown).toBeVisible();
 await expect(h.getByRole('button',{name:'Export filtered aggregate CSV'})).toBeDisabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goBack();
 await expect(rows).toHaveCount(12);
 await page.goto('/#/trade?at-stago-history-month=2027-01');
 await page.reload();
 await h.getByText('Source coverage and duplicate reconciliation',{exact:true}).press('Space');
 await expect(table).toHaveCount(0);
 await expect(h.getByText('No publisher-listed archive months match the selected date.',{exact:true})).toBeVisible();
});

for(const width of [320,1440])test('refusal table controls cannot broaden sibling historical exports '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 const refusal=page.getByRole('region',{name:'Published FDA refusal records'});
 const exports=h.getByRole('group',{name:'Historical archive downloads'});
 const status=h.getByRole('status',{name:'Selected archive coverage'});
 const origin='at-stago-history-origin',month='at-stago-history-month';
 const path='/#/trade?country=US&'+month+'=2016-01';
 const malformed=path+'&'+origin+'=US?bogus&'+origin+'=FR';
 const valid=path+'&at-stago-history-fei=2245451';
 const query=()=>{const hash=new URL(page.url()).hash;return new URLSearchParams(hash.slice(hash.indexOf('?')));};
 const controls=[
  {field:'search',value:'Ireland',act:async()=>{await refusal.getByLabel('Search this table').fill('Ireland');await refusal.getByRole('button',{name:'Search table'}).click();}},
  {field:'columns',value:/publisher/,act:async()=>{
   const disclosure=refusal.locator('details.analytical-columns');
   if(await disclosure.getAttribute('open')===null)await disclosure.getByText('Columns',{exact:true}).press('Enter');
   await disclosure.getByRole('checkbox',{name:'Publisher'}).check();
  }},
  {field:'size',value:'10',act:async()=>{await refusal.getByLabel('Rows per page').selectOption('10');}},
 ];
 for(const {field,value,act} of controls){
  await page.goto(field==='size'?malformed.replace('#/trade','#trade'):malformed);
  await expect(status).toContainText('not a reviewed zero');
  await act();
  await expect.poll(()=>query().get('at-trade-fda-refusals-'+field)).toEqual(typeof value==='string'?value:expect.stringMatching(value));
  expect(query().getAll(origin)).toEqual(['US?bogus','FR']);
  await expect(status).toContainText('not a reviewed zero');
  await expect(exports.getByRole('button',{name:/^Export/}).nth(0)).toBeDisabled();
  await expect(exports.getByRole('button',{name:/^Export/}).nth(1)).toBeDisabled();

  await page.goto(valid);
  const before=h.getByRole('button',{name:'Export rows and coverage (JSON)'});
  const downloadBytes=async()=>{
   const event=page.waitForEvent('download');await before.click();
   return readFileSync((await (await event).path())!,'utf8');
  };
  const stored=await downloadBytes();
  await act();
  await expect.poll(()=>query().get('at-trade-fda-refusals-'+field)).toEqual(typeof value==='string'?value:expect.stringMatching(value));
  expect(query().get(month)).toBe('2016-01');
  expect(query().get('at-stago-history-fei')).toBe('2245451');
  expect(await downloadBytes()).toBe(stored);
 }
});

for(const width of [320,1440])test('manufacturer and month coverage stays in the existing archive disclosure '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 const outbound:string[]=[];
 await context.route('**/*',r=>{
  const url=new URL(r.request().url());if(url.hostname==='127.0.0.1')return r.continue();
  outbound.push(url.href);return r.abort();
 });
 await page.goto('/#/trade');
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 const summary=h.getByText('Source coverage and duplicate reconciliation',{exact:true});
 const passage=h.getByTestId('history-fei-month-scope');
 const fei=h.getByLabel('Reported manufacturer FEI',{exact:true});
 const month=h.getByLabel('Source archive month',{exact:true});
 await expect(passage).toBeHidden();
 await summary.press('Enter');
 await expect(passage).toContainText('1,310 selected pairs: 594 with retained rows, 686 with no retained row in the reviewed selection, and 30 unknown');
 await expect(passage.getByRole('link',{name:'coverage method'})).toHaveAttribute('href',/50966a67.*archive-role-month-reconciliation/);
 await fei.selectOption('2245451');
 await month.selectOption('2016-01');
 await expect(passage).toContainText('1 selected pair: 1 with retained rows, 0 with no retained row in the reviewed selection, and 0 unknown');
 const before=await passage.innerText();
 await h.getByLabel('Reported origin',{exact:true}).selectOption('FR');
 await expect(passage).toHaveText(before);
 for(const label of ['FDA commodity code','FDA disposition']){
  const control=h.getByLabel(label,{exact:true});
  await control.selectOption({index:1});
  await expect(passage).toHaveText(before);
 }
 await expect(passage).toContainText('uses date and manufacturer only');
 await month.selectOption('2016-02');
 await expect(passage).toContainText('0 with retained rows, 1 with no retained row in the reviewed selection, and 0 unknown');
 await month.selectOption('2026-11');
 await expect(passage).toContainText('The selected pair is unknown');
 await expect(passage).not.toContainText(/0 with|reviewed selection/);
 await expect(h.getByRole('button',{name:'Export rows and coverage (JSON)'})).toBeDisabled();
 await page.goBack();
 await expect(passage).toContainText('1 with no retained row in the reviewed selection');
 await page.goForward();
 await expect(passage).toContainText('The selected pair is unknown');
 await page.goto('/#/trade?at-stago-history-origin=US?bogus&at-stago-history-origin=FR');
 await expect(h.getByRole('status',{name:'Selected archive coverage'})).toContainText('not a reviewed zero');
 await expect(passage).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(outbound).toEqual([]);
});
