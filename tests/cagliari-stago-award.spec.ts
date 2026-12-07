import {test,expect} from '@playwright/test';

for(const width of [320,1440]){
 test(`Cagliari exact Italy award shows two distinct amounts and dates at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/organization?q=BA2917C74B&country=IT');
  const reader=page.getByRole('region',{name:'Cagliari hospital award to Stago Italia'});
  await expect(reader.getByRole('article')).toHaveCount(1);
  await expect(reader.getByText('€79,280 excluding VAT',{exact:true})).toBeVisible();
  await expect(reader.getByText('€750,000 excluding VAT',{exact:true})).toBeVisible();
  await expect(reader.getByText('Tender amount (not the award)',{exact:true})).toBeVisible();
  await expect(reader).toContainText('does not identify an analyzer model');
  await expect(reader).toContainText('does not prove payment, delivery, installation, import');
  await expect(reader.locator('time')).toHaveText(['2026-07-17','2026-09-23']);
  await reader.getByText('Original source and verification',{exact:true}).click();
  await expect(reader.getByRole('link',{name:'SardegnaCAT tender details and award outcome (new tab)'})).toHaveAttribute('href',/DettaglioProcedura\.asp\?ID=158442$/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const jurisdiction=page.getByLabel('Evidence jurisdiction');
  await jurisdiction.selectOption('FR');
  await expect(reader).toHaveCount(0);
  await expect(page).toHaveURL(/q=BA2917C74B&country=FR$/);
  await page.goBack();
  await expect(reader).toBeVisible();
  await page.goto('/#/organization?q=ST%20GENESIA&country=IT');
  await expect(reader).toHaveCount(0);
 });
}
