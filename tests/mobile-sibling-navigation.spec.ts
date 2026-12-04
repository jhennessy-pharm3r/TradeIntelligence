import {expect,test} from '@playwright/test';

for(const width of [320,390,768,1440])test(`retired Market links present an accessible Stago return at ${width}px`,async({page},testInfo)=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/market?origin=IN&period=2026-08');
  await expect(page.getByRole('heading',{name:'Market view retired',level:1})).toBeVisible();
  await expect(page.getByRole('navigation',{name:'Market workspaces',exact:true})).toHaveCount(0);
  const main=page.locator('main');
  await expect(main.locator('a[href="#/products"]')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  if(width===320||width===1440)await page.screenshot({path:testInfo.outputPath(`retired-market-${width}.png`)});
  await main.locator('a[href="#/products"]').press('Enter');
  await expect(page).toHaveURL('/#/products');
  await page.goBack();
  await expect(page.getByRole('heading',{name:'Market view retired',level:1})).toBeVisible();
});

