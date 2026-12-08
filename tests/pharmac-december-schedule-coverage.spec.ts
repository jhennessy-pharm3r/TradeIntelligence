import {expect,test} from '@playwright/test';

for(const width of [320,1440]) test(`December Pharmac scope is context only at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/products?q=Pharmac&country=NZ');
  const panel=page.getByRole('region',{name:'New Zealand listing evidence',exact:true});
  const coverage=panel.getByLabel('December 2026 Pharmac schedule coverage');
  await expect(panel.getByRole('article')).toHaveCount(2);
  await coverage.locator('summary').press('Enter');
  await expect(coverage.getByRole('link',{name:/Open Pharmac's hospital device list/})).toHaveAttribute('href','https://www.pharmac.govt.nz/hospital-devices/devices-list');
  await expect(coverage.getByRole('listitem')).toHaveCount(2);
  await expect(coverage).toContainText('0 matches in 192,489 rows');
  await expect(coverage).toContainText('0 matches in 1,745 rows');
  await expect(coverage).toContainText('Health NZ manages diagnostic and lab equipment');
  await expect(coverage).toContainText('does not show that Stago was delisted');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const search=page.getByRole('search').getByRole('textbox');
  await search.fill('Triolab');await search.press('Enter');
  await expect(coverage).toHaveCount(0);
  await expect(panel.getByRole('article')).toHaveCount(0);
  await page.goto('/#/products?q=Pharmac&country=US');
  await expect(page.getByLabel('December 2026 Pharmac schedule coverage')).toHaveCount(0);
});
