import {expect,test} from '@playwright/test';

for(const width of [320,1440]){
 test(`VA keeps actual and possible commitments separate at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/organization?q=36C26126Q0193&country=US');
  const card=page.getByRole('region',{name:/VA Quantra supplies/});
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('$164,600 committed');
  await expect(card).toContainText('$411,500');
  await expect(card).toContainText('not amounts paid');
  const details=card.getByText('Original records and award history',{exact:true});
  await details.press('Enter');
  await expect(card.getByText(/Administrative change.*P00001.*No new funds committed/)).toBeVisible();
  await expect(card.getByText(/First option exercised.*P00002/)).toBeVisible();
  await expect(card.getByRole('link')).toHaveCount(2);
  await page.goto('/#/products?q=Quantra&country=US');
  await expect(card).toHaveCount(1);
  await expect(page.getByRole('region',{name:/Cook County: Quantra/})).toHaveCount(1);
  await expect(page.getByRole('region',{name:/Tarrant County: board-approved Quantra/})).toHaveCount(1);
  await page.goto('/#/products?q=36C26126P0353&country=CA');
  await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
  await expect(card).toHaveCount(0);
  await page.goto('/#/products?q=KT-0010&country=US');
  await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
  await expect(card).toHaveCount(0);
 });
}
