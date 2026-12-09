import {expect,test} from '@playwright/test';
for(const width of [320,1440]){
 test(`same Asserachrom lot without duplicate units at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/products?q=271288&country=CA');
  const c=page.getByRole('region',{name:/Asserachrom HPIA: lot 271288/});
  await expect(c.getByRole('article')).toHaveCount(1);
  await expect(c).toContainText('no UDI printed');
  await expect(c).not.toContainText('438');
  const opener=c.getByRole('link',{name:'Compare all three source records'});
  await opener.press('Enter');
  await expect(c.getByRole('heading',{level:2})).toBeFocused();
  await expect(c.getByRole('article')).toHaveCount(3);
  await expect(c).toContainText('438 units in commerce in total');
  await expect(c).toContainText('No quantities are given per market');
  await expect(c).toContainText('RC-25-0052');
  await page.keyboard.press('Tab');
  await expect(c.getByRole('link',{name:'Open the U.S. FDA record (new tab)'})).toBeFocused();
  await page.goBack();
  await expect(c.getByRole('article')).toHaveCount(1);
  await expect(opener).toBeFocused();
  await page.goForward();
  await expect(c.getByRole('heading',{level:2})).toBeFocused();
  await page.goto('/#/products?q=271288&country=BR');
  await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
  await expect(c).toHaveCount(0);
 });
}

for(const width of [320,1440]){
 test(`Asserachrom facility link restores its exact FDA disclosure at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/organization?country=US&record=fda-facility-2245451');
  const facility=page.getByRole('region',{name:'FDA device recall records for this FEI'});
  const c=page.getByRole('region',{name:/Asserachrom HPIA: lot 271288/});
  const event=facility.getByText('FDA event 98163 · 1 product record',{exact:true});
  const opener=facility.getByRole('link',{name:'Compare this lot with Health Canada and the Danish source'});
  await event.press('Enter');
  await opener.press('Enter');
  await expect(c.getByRole('heading',{level:2})).toBeFocused();
  await page.goBack();
  await expect(opener).toBeFocused();
  await expect(facility.getByRole('list',{name:'Product recall records for event 98163'})).toBeVisible();
  await page.goForward();
  await expect(c.getByRole('heading',{level:2})).toBeFocused();
  await page.goto('/#/overview');
  // Same-document navigation can return before React commits the intermediate
  // workspace. Confirm we left the comparison before testing direct re-entry.
  await expect(c).toHaveCount(0);
  await page.goto('/#/regulation?q=271288');
  await expect(c).toBeVisible();
  await expect(c.getByRole('heading',{level:2})).not.toBeFocused();
 });
}
