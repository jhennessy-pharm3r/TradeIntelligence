import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`manufacturer notice context preserves recall counts and exact scope at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/regulation?q=RA-77769');
  const panel=page.getByRole('region',{name:'STA Liquid Anti-Xa recall records',exact:true});
  const notices=panel.getByLabel('Manufacturer notices for this comparison', {exact:true});
  await expect(panel.getByRole('article')).toHaveCount(5);
  await expect(panel.getByRole('link',{name:/Open FDA recall/})).toHaveCount(4);
  await notices.locator('summary').press('Enter');
  await expect(notices.getByRole('link',{name:/Swissmedic, letter dated 2025-07-09/})).toBeVisible();
  await expect(notices.getByRole('link',{name:/Romania.*2025-07-01/})).toBeVisible();
  await expect(notices).toContainText('RIS-25-0006');
  await expect(notices).toContainText('03607450581041, 03607450581027');
  await expect(notices).toContainText('03607450590043, 03607450580303');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.getByLabel('Evidence jurisdiction').selectOption('US');
  await expect(notices).toHaveCount(0);
  await expect(panel.getByRole('article')).toHaveCount(4);
  await page.getByLabel('Evidence jurisdiction').selectOption('CA');
  await expect(notices).toHaveCount(0);
  await expect(panel.getByRole('article')).toHaveCount(5);
  await page.goto('/#/products?q=58104');
  await expect(panel.getByRole('article')).toHaveCount(1);
  await expect(notices).toHaveCount(0);
});
