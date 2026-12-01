import {expect,test} from '@playwright/test';

test('read only exact refusal charges at 320px with no outbound request, and preserve the shareable record',async({page})=>{
  const nonlocal:string[]=[];
  await page.setViewportSize({width:320,height:820});
  await page.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1') return route.continue();
    nonlocal.push(route.request().url());
    return route.abort();
  });
  const reader=page.getByRole('region',{name:'FDA refusal charge references'});
  await page.goto('/#/trade?country=US');
  const newer=page.getByRole('link',{name:/Tcoag Ireland Limited/});
  await newer.focus();
  await newer.press('Enter');
  await expect(page.getByRole('article',{name:'Tcoag Ireland Limited'})).toBeFocused();
  await expect(page).toHaveURL(/record=fda-refusal-line-ca5a98fe036e92e7ea23/);
  await expect(reader.getByRole('list',{name:'Charge IDs reported on this refusal line'}).getByRole('listitem')).toHaveCount(3);
  for(const expected of ['2026-04-21','2026-11-05','ACT_SECTION_CHARGES.csv','118','508','3280','FRNMFGREG-3280']){
    await expect(reader.getByText(expected,{exact:true})).toBeVisible();
  }
  await expect(reader.getByText(/does not establish which dictionary wording was in effect/)).toBeVisible();
  await expect(reader.getByText(/3741/)).toHaveCount(0);
  await expect(reader.getByRole('link',{name:/Open FDA ZIP with charge dictionary/})).toHaveAttribute(
    'href','https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2024-present.zip'
  );
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.reload();
  await expect(reader.getByText('FRNMFGREG-3280',{exact:true})).toBeVisible();
  await page.goBack();
  await expect(reader).toHaveCount(0);
  await page.getByRole('link',{name:/Diagnostica Stago - Taverny Site/}).click();
  await expect(reader.getByRole('list',{name:'Charge IDs reported on this refusal line'}).getByRole('listitem')).toHaveCount(1);
  await expect(reader.getByText('2012-07-13',{exact:true})).toBeVisible();
  await expect(reader.getByText('2020',{exact:true})).toBeVisible();
  await expect(reader.getByText('3280',{exact:true})).toHaveCount(0);
  await page.goto('/#/products?country=US&q=K212183&record=fda-decision-jpa-k212183');
  await expect(page.getByRole('region',{name:'FDA decision facts in app'})).toBeVisible();
  await expect(reader).toHaveCount(0);
  expect(nonlocal).toEqual([]);
});
