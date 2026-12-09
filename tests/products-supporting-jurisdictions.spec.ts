import {test,expect} from '@playwright/test';

test('Products jurisdiction filter opens the Canada source companion and other supporting registers and keeps query and scope',async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    outbound.push(route.request().url());return route.abort();
  });
  await page.setViewportSize({width:320,height:850});
  const filter=page.getByLabel('Evidence jurisdiction');
  await page.goto('/#/products?q=STA');
  const choices=filter.locator('optgroup[label="Supporting product records"] option');
  await expect(choices).toHaveText(['Argentina','Australia','Brazil','Switzerland','Chile','Colombia','Czechia','Estonia','Spain','United Kingdom','Italy','Japan','Malaysia','Netherlands','New Zealand','Romania','Taiwan']);
  await expect(filter.locator('option[value=AR]')).toHaveCount(1);
  await expect(filter.locator('option[value=CA]')).toHaveCount(1);
  await expect(filter.locator('option[value=ES]')).toHaveCount(1);
  await expect(filter.locator('option[value=IE]')).toHaveCount(1);
  for(const [code,region] of [
    ['BR','Brazil supporting equipment evidence'],['CA','Canada equipment source companions'],
    ['IT','Italy Ministry of Health instrument register records'],
    ['TW','Taiwan FDA instrument licence records'],
  ] as const){
    await filter.selectOption(code);
    await expect(page).toHaveURL(new RegExp('q=STA&country='+code+'$'));
    await expect(page.getByRole('heading',{name:region,exact:true})).toBeVisible();
    await expect(page.getByLabel('Search published evidence')).toHaveValue('STA');
    if(code==='IT'||code==='TW')await expect(page.getByText('No standalone product records match these filters.',{exact:false})).toBeVisible();
    await page.goBack();
    await expect(filter).toHaveValue('');
  }
  await page.goForward();
  await expect(filter).toHaveValue('TW');
  await expect(page.getByRole('region',{name:'Taiwan FDA instrument licence records'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goto('/#/products?q=T1202');
  await expect(filter.locator('option[value=MY]')).toHaveCount(1);
  await filter.selectOption('MY');
  await expect(page).toHaveURL(/q=T1202&country=MY$/);
  await expect(page.getByLabel('Search published evidence')).toHaveValue('T1202');
  await expect(page.getByRole('region',{name:'Tcoag registration scope in Malaysia'})).toContainText('T1202 is not listed in this family entry');
  await page.goBack();
  await expect(filter).toHaveValue('');
  await page.goto('/#/evidence');
  await expect(choices).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'Public evidence records'})).toBeVisible();
  expect(outbound).toEqual([]);
});
