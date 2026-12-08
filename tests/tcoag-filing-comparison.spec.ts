import {test,expect} from '@playwright/test';

for(const width of [320,1440])test(`Tcoag filing comparisons preserve exact source roles at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/products?q=Destiny+Plus');
  const card=page.getByRole('region',{name:'Destiny Plus: compare regulator records'});
  await expect(card).toBeVisible();
  await expect(card.getByRole('article')).toHaveCount(3);
  await expect(card).toContainText('No shared identifier proves');
  await expect(card).toContainText('2019-09-06');
  await expect(card).toContainText('Sigma Diagnostics');
  await expect(card).toContainText('H01000P');
  await expect(card).toContainText('A9474');
  await card.getByRole('link',{name:'Brazil registration',exact:true}).click();
  await expect(page).toHaveURL(/q=81457600004&country=BR$/);
  await expect(card.getByRole('article')).toHaveCount(1);
  await expect(card.getByRole('heading',{name:'Brazil · Anvisa registration 81457600004'})).toBeVisible();
  await page.goBack();
  await expect(card.getByRole('article')).toHaveCount(3);
  await page.goto('/#/products?q=DT+100&country=US');
  await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'DT 100: compare regulator records'})).toHaveCount(0);
});
