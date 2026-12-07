import {test,expect} from '@playwright/test';

for(const width of [320,1440]){
 test(`Chile award drill-through stays on the exact line at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/products');
  const country=page.getByLabel('Evidence jurisdiction');
  await country.selectOption('CL');
  const reader=page.getByRole('region',{name:'Hospital de Santa Cruz: Stago cuvette award'});
  await expect(reader).toBeVisible();
  await expect(reader.getByRole('link',{name:'Open award item 42947652'})).toBeVisible();
  const item=reader.getByRole('link',{name:'Open award item 42947653'});
  await item.click();
  await expect(page).toHaveURL(/q=42947653&country=CL/);
  await expect(reader.getByText('STA Satellite Cuvettes',{exact:true})).toBeVisible();
  await expect(reader.getByText('STA Compact Max cuvettes',{exact:true})).toHaveCount(0);
  await expect(reader.getByText(/no catalogue reference|neither line prints/i)).toBeVisible();
  await page.goBack();
  await expect(item).toBeVisible();
  await expect(country).toHaveValue('CL');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 });
}
