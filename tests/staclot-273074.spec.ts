import {test,expect} from '@playwright/test';
for(const width of [320,1440])test('scope Staclot 273074 by original regulator '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/regulation?q=Z-3047-2026');
 const card=page.getByRole('region',{name:'Staclot Protein S: lot 273074',exact:true});
 await expect(card.getByRole('article')).toHaveCount(3);
 await expect(card.getByText('5,220 units in total',{exact:true})).toBeVisible();
 await expect(card.getByText('2026-08-28',{exact:true})).toBeVisible();
 await expect(card.getByText('2026-09-09',{exact:true})).toBeVisible();
 await card.getByRole('link',{name:'Colombia source only'}).click();
 await expect(card.getByRole('article')).toHaveCount(1);
 await expect(card.getByText('5,220 units in total')).toHaveCount(0);
 await expect(card.getByText(/limited to the two named firms/)).toBeVisible();
 await expect(card.getByRole('link',{name:/Original notice, page 2/})).toHaveAttribute('href',/10003\/pdf#page=2$/);
 await page.goBack();await expect(card.getByRole('article')).toHaveCount(3);
 await card.getByRole('link',{name:'Denmark source only'}).click();
 await expect(card.getByRole('article')).toHaveCount(1);
 await expect(card.getByRole('link',{name:/Dutch health inspectorate/})).toHaveCount(0);
 await expect(card.getByText(/Case 2026073131/)).toBeVisible();
 await page.goto('/#/products?country=NL&q=273074');await expect(card.getByRole('link',{name:/Dutch health inspectorate/})).toBeVisible();
 await expect(card.getByRole('link',{name:/Danish Medicines Agency/})).toHaveCount(0);
 for(const hash of ['/trade?q=273074','/products?country=CA&q=273074','/regulation?q=27307','/regulation?q=RA-71861']){
  await page.goto('/#'+hash);await expect(card).toHaveCount(0);
 }
});
