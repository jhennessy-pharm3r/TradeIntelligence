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
    await expect(date.getByText(txt,{exact:true})).toBeVisible();
  }
  await expect(date.getByText(/results\[6\] \(zero-based\) · CDRH 217753/)).toBeVisible();
  await expect(date.getByRole('link')).toHaveAttribute('href',/res\.cfm\?id=217753$/);
  await evidence.getByText('Show FDA recall source fingerprint',{exact:true}).click();
  await expect(evidence.getByText('feb560019dd3bcc99ae92e057f1d98f166e4a42b7252c4d35c3676e942d874f6',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.reload();
  await expect(evidence).toBeVisible();
  await page.goBack();
  await expect(evidence).toHaveCount(0);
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
