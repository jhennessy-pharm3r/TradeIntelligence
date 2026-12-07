import {test,expect} from '@playwright/test';

for(const width of [320,1440]){
 test(`Czech repair order keeps its exact scope and source at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/organization?q=31455056&country=CZ');
  const order=page.getByRole('region',{name:'Kyjov: STA-Compact Max 3 service order'});
  await expect(order).toBeVisible();
  await expect(order.getByText('CZK 84,269.95 excluding VAT',{exact:true})).toBeVisible();
  await order.getByText('Order identifiers and original source',{exact:true}).click();
  await expect(order.getByRole('link',{name:'Official register record (new tab)'})).toHaveAttribute('href','https://smlouvy.gov.cz/smlouva/31455056');
  const jurisdiction=page.getByLabel('Evidence jurisdiction');
  await jurisdiction.selectOption('CL');
  await expect(order).toHaveCount(0);
  await page.goBack();
  await expect(jurisdiction).toHaveValue('CZ');
  await expect(order).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 });
}
