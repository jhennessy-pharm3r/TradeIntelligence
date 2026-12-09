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
  await expect(card).toContainText('USAspending lists Durham, North Carolina');
  const use=card.getByText('What the VA reported about where Quantra was used',{exact:true});
  await use.press('Enter');await expect(use).toBeFocused();
  await expect(card).toContainText('historical use reported by the VA');
  await expect(card).toContainText('VA-owned Quantra analyzer');
  await expect(card).toContainText('whether the analyzer is still in use');
  await expect(card.getByRole('link',{name:/VA statement of work/})).toHaveAttribute('href',/4236f9f5b40b4985a33bf47181ce4442\/download$/);
  await expect(card.getByRole('link',{name:/VA sole-source justification/})).toHaveAttribute('href',/f0a77a47b36a42cea04c42a4c57399b5\/download#page=1$/);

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
