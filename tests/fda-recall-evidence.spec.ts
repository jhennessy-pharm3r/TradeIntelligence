import {expect,test} from '@playwright/test';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

test('offline mobile recall grouping, keyboard drilldown, distinct dates, same-record listing and Back',async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1')return route.continue();
    outbound.push(url.href);
    return route.abort();
  });
  await page.setViewportSize({width:320,height:840});
  await page.goto('/#/organization?country=US');
  const listUrl=page.url();
  const search=page.getByRole('search').getByLabel('Search published evidence');
  const jurisdiction=page.getByRole('search').getByLabel('Evidence jurisdiction');
  await expect(search).toHaveValue('');
  await expect(jurisdiction).toHaveValue('US');
  const facilities=page.getByRole('region',{name:'FDA facility address records'});
  const list=facilities.getByRole('list',{name:'FDA establishment IDs in view'});
  const link=list.getByRole('link',{name:/2245451/});
  await link.focus();
  await link.press('Enter');
  const parent=facilities.getByRole('article',{name:'DIAGNOSTICA STAGO, INC.'});
  await expect(parent).toBeFocused();
  await expect(page).toHaveURL(/record=fda-facility-2245451$/);
  const evidence=parent.getByRole('region',{name:'FDA device recall records for this FEI'});
  await expect(evidence).toContainText('7 product recall records under 4 reported FDA event IDs');
  await expect(evidence).toContainText('does not identify an affected physical site');
  await expect(parent.getByRole('region',{name:'FDA device listings: selected equipment'})).toBeVisible();
  const group=evidence.getByText('FDA event 97287 · 4 product records',{exact:true});
  await group.focus();
  await group.press('Enter');
  await expect(evidence.getByRole('list',{name:'Product recall records for event 97287'}).getByRole('listitem')).toHaveCount(4);
  await evidence.getByText('FDA event 98163 · 1 product record',{exact:true}).click();
  const date=evidence.getByRole('list',{name:'Product recall records for event 98163'});
  for(const txt of ['Z-1084-2026','Firm initiation','2025-12-15','FDA posting','2026-01-14']){
    await expect(date.locator('li > dl').getByText(txt,{exact:true})).toBeVisible();
  }
  await expect(date.getByText(/results\[6\] \(zero-based\) · CDRH 217753/)).toBeVisible();
  await expect(date.getByRole('link')).toHaveAttribute('href',/res\.cfm\?id=217753$/);
  await evidence.getByText('Show FDA recall source fingerprint',{exact:true}).click();
  await expect(evidence.getByText('feb560019dd3bcc99ae92e057f1d98f166e4a42b7252c4d35c3676e942d874f6',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const detailUrl=page.url();
  const historyEntry=()=>page.evaluate(()=>({length:history.length,state:history.state}));
  const beforeReload=await historyEntry();
  // See #220: Firefox Playwright page.reload() can insert a second navigation
  // instead of reloading the current fragment entry. Require a genuine reload.
  await Promise.all([
    page.waitForEvent('load'),
    page.evaluate(()=>{setTimeout(()=>location.reload(),0);}),
  ]);
  expect(await page.evaluate(()=>(performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming).type)).toBe('reload');
  await expect(page).toHaveURL(detailUrl);
  await expect(parent).toBeFocused();
  await expect(evidence).toBeVisible();
  await expect(search).toHaveValue('');
  await expect(jurisdiction).toHaveValue('US');
  expect(await historyEntry()).toEqual(beforeReload);
  await page.goBack();
  await expect(page).toHaveURL(listUrl);
  await expect(evidence).toHaveCount(0);
  await expect(link).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(jurisdiction).toHaveValue('US');
  await list.getByRole('link',{name:/3004737529/}).click();
  await expect(facilities.getByRole('article',{name:'DSRV, INC.'})).toBeVisible();
  await expect(facilities.getByRole('region',{name:'FDA device recall records for this FEI'})).toHaveCount(0);
  expect(outbound).toEqual([]);
});

test('built JS does not package recall acquisition controls, the upstream receipt or raw narrative fields',()=>{
  const root='dist';
  const js=readdirSync(root,{recursive:true}).filter(p=>String(p).endsWith('.js'))
    .map(p=>readFileSync(join(root,String(p)),'utf8')).join('\n');
  expect(js).toContain('Z-1084-2026');
  for(const marker of [
    'product_records_per_source_event_id','direct_fda_controls','upstream_discovery','recall-receipt.json',
    '9ba9478aada48b78dcd1f5a2c6b96f347eb2e78525a147c5047d93f888ae17ac',
    '073e23aa4bcb34a8365aac21de0bf5feae4ec4b98a6fcb8c45211b2ec50678f6',
    'recall_status','reason_for_recall'
  ])expect(js).not.toContain(marker);
});

test('enforcement companions are exact and keyboard-readable at 320px without outbound requests',async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.hostname==='127.0.0.1')return route.continue();
    outbound.push(u.href);
    return route.abort();
  });
  await page.setViewportSize({width:320,height:820});
  await page.goto('/#/organization?country=US&record=fda-facility-2245451');
  const evidence=page.getByRole('region',{name:'FDA device recall records for this FEI'});
  await expect(evidence).toContainText('7 product recall records under 4 reported FDA event IDs');
  const group=evidence.getByText('FDA event 97287 · 4 product records',{exact:true});
  await group.focus();
  await group.press('Enter');
  const entries=evidence.getByRole('list',{name:'Product recall records for event 97287'}).getByRole('listitem');
  await expect(entries).toHaveCount(4);
  const item=entries.filter({hasText:'Z-2473-2025'});
  const disclosure=item.getByText('FDA Enforcement Report for Z-2473-2025',{exact:true});
  await disclosure.focus();
  await disclosure.press('Enter');
  await expect(disclosure).toBeFocused();
  const companion=item.locator('details');
  await expect(companion).toContainText('not a new event');
  await expect(companion).toContainText('The report does not publish an FEI');
  for(const [label,day] of [
    ['CDRH recall posting','2025-08-28'],
    ['FDA center classification date (as reported)','2025-08-29'],
    ['FDA Enforcement Report issued','2025-09-03'],
  ]){
    await expect(companion.getByText(label,{exact:true})).toBeVisible();
    await expect(companion.locator('dd').filter({hasText:day}).locator('time')).toHaveAttribute('datetime',day);
  }
  await expect(companion.getByText('results[0] (zero-based) · API vintage 2026-11-25',{exact:true})).toBeVisible();
  await expect(companion.getByText('24203bdf31c5a955e6973a27b75065a3ee82fe391f0e49a092f945ac5c9f1745',{exact:true})).toBeVisible();
  const link=companion.getByRole('link',{name:/exact FDA Enforcement Report query for Z-2473-2025/});
  await expect(link).toHaveAttribute('href','https://api.fda.gov/device/enforcement.json?search=recall_number%3A%22Z-2473-2025%22&limit=25');
  await expect(link).toHaveAttribute('target','_blank');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  for(const label of ['FDA event 96937 · 1 product record','FDA event 97596 · 1 product record','FDA event 98163 · 1 product record']){
    await evidence.getByText(label,{exact:true}).click();
  }
  await expect(evidence.locator('summary').filter({hasText:/^FDA Enforcement Report for Z-/})).toHaveCount(7);
  expect(outbound).toEqual([]);
});

test('built JS contains companion dates and fingerprint, not report acquisition metadata or raw attributes',()=>{
  const root='dist';
  const js=readdirSync(root,{recursive:true}).filter(p=>String(p).endsWith('.js'))
    .map(p=>readFileSync(join(root,String(p)),'utf8')).join('\n');
  expect(js).toContain('24203bdf31c5a955e6973a27b75065a3ee82fe391f0e49a092f945ac5c9f1745');
  for(const field of [
    'enforcement-report-receipt.json','deviceenforcement_reference.pdf','compared_fields','companion_cdrh_record_id',
    'source_queries','reported_fei_records','center_classification_date_as_reported','product_quantity','reason_for_recall',
    'distribution_pattern','f7ab1325e8f7d48ae9475b75f0ba8f71deffb888e55ae8abe71c07f03031b174',
    '5ab741a71a5a688bcaae42ced77811edd2418e2d255586377fa2fbf33cbe27f7'
  ])expect(js).not.toContain(field);
});
