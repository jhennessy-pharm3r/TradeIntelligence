import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`historical Tcoag recipient evidence stays separate at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/organization?country=US&geo=CH&q=Tcoag+US%2C+Inc.');
  const scope=page.getByRole('complementary',{name:'Historical U.S. awards to Tcoag US Inc.',exact:true});
  await expect(scope.locator('summary')).toHaveCount(4);
  await expect(scope).toContainText('$196,542.95 committed');
  await expect(scope).toContainText('18 funding actions');
  await scope.locator('summary').filter({hasText:'W91YU010P0723'}).press('Enter');
  await scope.getByRole('link',{name:'Open award W91YU010P0723',exact:true}).press('Enter');
  await expect(page).toHaveURL(/geo=CH.*q=W91YU010P0723/);
  await expect(scope.locator('summary')).toHaveCount(1);
  await expect(scope.getByRole('heading')).toBeFocused();
  await expect(scope).toContainText('DIAGNOSTICA STAGO INC (ND7MY2A4ZUE9)');
  await expect(scope).toContainText('does not establish ownership');
  await expect(scope.getByRole('link',{name:'USAspending original award (new tab)'})).toHaveAttribute('href','https://www.usaspending.gov/award/CONT_AWD_W91YU010P0723_9700_-NONE-_-NONE-/');
  await page.goBack();
  await expect(scope.locator('summary')).toHaveCount(4);
  await expect(scope.getByRole('heading')).toBeFocused();
  await expect(scope).toContainText('STAGO INTERNATIONAL (MEHGB3JB5RV6)');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.goto('/#/organization?country=CA&q=Tcoag+US+Inc');
  await expect(scope).toHaveCount(0);
  await page.goto('/#/products?country=US&q=W91YU010P0723');
  await expect(scope).toHaveCount(0);
  await page.goto('/#/organization?country=US&q=Diagnostica+Stago+Inc');
  await expect(scope).toHaveCount(0);
});
