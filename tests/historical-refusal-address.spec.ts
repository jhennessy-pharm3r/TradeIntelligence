import {expect,test} from '@playwright/test';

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
