import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('UK Stago control filings retain exact company and date scope '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const region=page.getByRole('region',{name:'Filed control status'});
 await page.goto('/#/organization?country=GB&q=05335357');
 await expect(region.getByText(/0 active listed persons and 1 active statement/)).toBeVisible();
 await expect(region.getByRole('link',{name:'Open the public control register'})).toHaveAttribute('href',/company\/05335357\/persons-with-significant-control$/);
 for(const code of ['PSC07','PSC08']){
  const card=region.getByRole('region',{name:code+' control filing'});
  await expect(card.getByText('2026-07-16',{exact:true})).toBeVisible();
  await expect(card.getByText('2026-04-28',{exact:true})).toBeVisible();
  await expect(card.getByRole('link',{name:'Open '+code+' original, page 1'})).toHaveAttribute('href',/\/filing-history\/[^/]+\/document#page=1$/);
 }
 await expect(region.getByText(/do not say the company has no owners/)).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goto('/#/organization?country=GB&q=PSC08');
 await expect(region).toBeVisible();
 for(const route of ['organization?country=GB&q=04524238','organization?country=GB&q=PSC','organization?country=FR&q=05335357','organization?q=05335357','products?country=GB&q=05335357']){
  await page.goto('/#/'+route);await expect(region).toHaveCount(0);
 }
});
