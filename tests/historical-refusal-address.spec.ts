import {expect,test} from '@playwright/test';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

// These hashes are approved only in the respective standalone Trade archive audits.
const archive2002='443c6bdb027cee14e85ce57e5f78e765e05ead8c693bea332f6bb9587d46e2f2';

const archive2007='50e5b988e5a9bef44087691232365e50ba67c2da55b9f45de706cb4ac40b988c';

test('historical address is available only on the existing Irish FDA refusal, separate from facility status',async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.hostname==='127.0.0.1')return r.continue();
    outbound.push(url.href);
    return r.abort();
  });
  await page.setViewportSize({width:320,height:810});
  await page.goto('/#/trade?country=US');
  const link=page.getByRole('link',{name:/Tcoag Ireland Limited/});
  await link.focus();
  await link.press('Enter');
  const detail=page.getByRole('article',{name:'Tcoag Ireland Limited'});
  const address=detail.getByRole('region',{name:'Manufacturer address as reported on this refusal'});
  await expect(detail).toBeFocused();
  await expect(page).toHaveURL(/#\/trade\?country=US&record=fda-refusal-line-ca5a98fe036e92e7ea23$/);
  for(const field of ['Southern Cross Road','Bray','Co. WICKLOW','IE','2026-04-21']){
    await expect(address.getByText(field,{exact:true})).toBeVisible();
  }
  await expect(address).toContainText('does not establish an FDA-registered or current operating site');
  await expect(address).toContainText('REFUSAL_ENTRY_2024-Oct2026.csv, data row 50318');
  await expect(detail.getByRole('region',{name:'FDA refusal charge references'})).toBeVisible();
  await expect(detail).not.toContainText(archive2002);
  await expect(detail).not.toContainText(archive2007);
  await expect(page.getByText(/^Original FDA Refusal Archives audit/)).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.reload();
  await expect(address).toBeVisible();
  await page.goBack();
  await expect(address).toHaveCount(0);
  await page.getByRole('link',{name:/Diagnostica Stago - Taverny Site/}).click();
  const other=page.getByRole('article',{name:'Diagnostica Stago - Taverny Site'});
  await expect(other.getByRole('region',{name:'FDA refusal charge references'})).toBeVisible();
  await expect(other.getByRole('region',{name:'Manufacturer address as reported on this refusal'})).toHaveCount(0);
  await page.goto('/#/organization?country=US&record=fda-facility-3009022753');
  const weekly=page.getByRole('region',{name:'FDA facility address records'});
  await expect(weekly.getByRole('heading',{name:'Unresolved in this snapshot'})).toBeVisible();
  await expect(weekly).not.toContainText('Southern Cross Road');
  expect(outbound).toEqual([]);
});

test('production bundle excludes the full historical refusal proof and replay internals',()=>{
  const root='dist';
  const js=readdirSync(root,{recursive:true}).filter(p=>String(p).endsWith('.js'))
    .map(p=>readFileSync(join(root,String(p)),'utf8')).join('\n');
  expect(js).toContain('Southern Cross Road');
  expect(js).toContain(archive2002); // The separate archive audits have their own source receipts.
  expect(js).toContain(archive2007);
  for(const marker of [
    'scoped_archives_without_originals','requested_exact_feis','source_records_scanned','exact_fei_rows',
    'historical-refusal-address-receipt.json','393113'
  ])expect(js).not.toContain(marker);
});
