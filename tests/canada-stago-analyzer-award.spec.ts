import {test,expect} from '@playwright/test';

for(const width of [320,1440])test('Canadian analyzer procurement is one case with distinct source fields at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const card=page.getByRole('region',{name:'Stago Canada: automated coagulation analyzer award'});
 await page.goto('/#/organization?country=CA');
 const link=page.getByRole('link',{name:'View the Stago Canada analyzer award'});
 await link.focus();await link.press('Enter');
 await expect(card).toBeVisible();
 await expect(card.getByText('2017-06-23',{exact:true})).toBeVisible();
 await expect(card.getByText('2017-06-06',{exact:true})).toBeVisible();
 await expect(card.getByText('CAD 232,871.00',{exact:true})).toBeVisible();
 await expect(card.getByText('CAD 232,870.40',{exact:true})).toBeVisible();
 await expect(card.getByText(/requested 7 analyzers.*does not confirm/s)).toBeVisible();
 await card.getByText('Review the original records and amounts',{exact:true}).click();
 await expect(card.getByRole('link',{name:'CanadaBuys version 002'})).toHaveAttribute('href',/pv-002$/);
 await expect(card.getByRole('link',{name:'National Defence original disclosure'})).toHaveAttribute('href',/C-2017-2018-Q3-00451$/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goBack();await expect(link).toBeVisible();await expect(card).toHaveCount(0);
 await page.goto('/#/organization?'+new URLSearchParams({q:'W6369-17A013/A'}));
 await expect(card).toBeVisible();
 for(const route of ['products?country=CA&q=W6369-17A013%2FA','organization?country=US&q=W6369-17A013%2FA','organization?country=CA&q=W6369-21-A083','organization?record=other&country=CA&q=W6369-17A013%2FA']){
  await page.goto('/#/'+route);await expect(card).toHaveCount(0);
 }
});
