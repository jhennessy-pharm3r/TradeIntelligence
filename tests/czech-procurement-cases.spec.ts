import {test,expect} from '@playwright/test';

for(const width of [320,1440]){
 test(`linked Czech amendment stays one case on the exact record route at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/products?q=32310252&country=CZ');
  const region=page.getByRole('region',{name:'Brno and Ivančice contract records'});
  await expect(region).toBeVisible();
  await expect(region.getByRole('article')).toHaveCount(1);
  await expect(region.getByText('CZK 396,165 excluding VAT',{exact:true})).toHaveCount(1);
  await expect(region.getByText(/not a second analyzer/)).toBeVisible();
  await region.getByRole('link',{name:'24915535',exact:true}).click();
  await expect(page).toHaveURL(/q=24915535&country=CZ/);
  await expect(region.getByRole('link',{name:'Linked amendment 32310252 (new tab)'})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/q=32310252&country=CZ/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 });
}
