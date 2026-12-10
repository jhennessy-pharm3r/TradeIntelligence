import {test,expect} from '@playwright/test';

for(const width of [320,1440])test('K263879 uses the exact FDA review and excludes the mismatched summary '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const r=page.getByRole('region',{name:'FDA decision K263879'});
 await page.goto('/#/products?country=US&q=K263879');
 await expect(r.getByText('2026-10-30',{exact:true})).toBeVisible();
 await expect(r.getByText('2026-11-27',{exact:true})).toBeVisible();
 await expect(r.getByRole('link',{name:'Open the FDA decision record'})).toHaveAttribute('href',/ID=K263879$/);
 await expect(r.getByRole('link',{name:'Open the FDA review, page 1'})).toHaveAttribute('href',/reviews\/K263879\.pdf#page=1$/);
 await r.getByText('Why the indexed summary is not included',{exact:true}).click();
 await expect(r.getByText(/another application number \(K261010\)/)).toBeVisible();
 await expect(r.locator('a[href*="/pdf26/K263879.pdf"]')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await r.getByRole('link',{name:/separate STA R Max 3 decision/}).click();
 await expect(page).toHaveURL(/q=K212183/);
 await expect(r).toHaveCount(0);
 await page.goBack();await expect(r).toBeVisible();
 for(const route of ['products?country=CA&q=K263879','products?q=K26387','products?q=K261010','regulation?q=K263879','products?record=existing&q=K263879']){
  await page.goto('/#/'+route);await expect(r).toHaveCount(0);
 }
});
