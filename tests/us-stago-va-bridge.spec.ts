import {expect,test} from '@playwright/test';

for(const width of [320,1440]){
 test(`VA bridge avoids double-counting and restores the exact opener at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/organization?country=US&geo=CH');
  const scope=page.getByRole('complementary',{name:/VA six-month coagulation agreement: one agreement, nine orders/});
  const entry=scope.getByRole('link',{name:'Read the agreement and nine orders',exact:true});
  await entry.press('Enter');
  await expect(page).toHaveURL(/country=US&geo=CH&at-us-va-bridge=36C24427A0013/);
  const heading=scope.getByRole('heading',{name:'VA agreement 36C24427A0013',exact:true});
  await expect(heading).toBeFocused();
  await expect(scope).toContainText('$251,046.93');
  await expect(scope).toContainText('$251,260.83');
  await expect(scope).toContainText('The records do not explain the difference');
  await expect(scope.getByRole('list',{name:'Nine orders under the VA agreement'}).getByRole('listitem')).toHaveCount(9);
  const lebanon=scope.getByRole('link',{name:'36C24427N0240',exact:true});
  await lebanon.press('Enter');
  const order=scope.getByRole('heading',{name:'VA order 36C24427N0240',exact:true});
  await expect(order).toBeFocused();
  await expect(scope).toContainText('$26,675.04 committed');
  await expect(scope).toContainText('separate from Lebanon award 36C24426N0469');
  await expect(scope).toContainText('Outlays were not reported');
  await page.goBack();
  await expect(lebanon).toBeFocused();
  await page.goBack();
  await expect(entry).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.goto('/#/organization?country=CA&q=36C24427N0240');
  await expect(scope).toHaveCount(0);
  await page.goto('/#/organization?country=US&q=36C24427N0240&at-us-va-bridge=36C24427A0013');
  await expect(heading).toHaveCount(0);
  await page.goto('/#/organization?q=36C24427N0240');
  await expect(order).toBeVisible();
  await scope.getByRole('link',{name:'Return to U.S. federal evidence'}).press('Enter');
  await expect(entry).toBeFocused();
 });
}
