import {expect,test} from '@playwright/test';
for(const width of [320,1440]){
 test(`same Asserachrom lot without duplicate units at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/products?q=271288&country=CA');
  const c=page.getByRole('region',{name:/Asserachrom HPIA: lot 271288/});
  await expect(c.getByRole('article')).toHaveCount(1);
  await expect(c).toContainText('no UDI printed');
  await expect(c).not.toContainText('438');
  await c.getByRole('link',{name:'Compare all three source records'}).press('Enter');
  await expect(c.getByRole('article')).toHaveCount(3);
  await expect(c).toContainText('438 units in commerce in total');
  await expect(c).toContainText('No quantities are given per market');
  await expect(c).toContainText('RC-25-0052');
  await page.goBack();
  await expect(c.getByRole('article')).toHaveCount(1);
  await page.goto('/#/products?q=271288&country=BR');
  await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
  await expect(c).toHaveCount(0);
 });
}
