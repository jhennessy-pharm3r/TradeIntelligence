import {test,expect} from '@playwright/test';
for(const width of [320,1440])test(`older Santa Cruz cuvette award remains a separate source at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:870});
 await page.goto('/#/products?q=35838841&country=CL');
 const prior=page.getByRole('region',{name:'Hospital de Santa Cruz: 2017 cuvette award',exact:true});
 const current=page.getByRole('region',{name:'Hospital de Santa Cruz: Stago cuvette award',exact:true});
 await expect(prior).toContainText('2 boxes at CLP 365,631 each (CLP 731,262 for the line)');
 await expect(prior).toContainText('CLP 12,127,880');
 await expect(prior).toContainText('does not say who supplied this line or give a catalogue reference');
 await expect(prior).not.toContainText('39430');
 await expect(current).toHaveCount(0);
 await prior.getByText('Open the original 2017 award',{exact:true}).press('Enter');
 await expect(prior.getByRole('link',{name:/Official ChileCompra award data/})).toHaveAttribute('href','https://apis.mercadopublico.cl/OCDS/data/award/2107-173-LE17');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 for(const q of ['42947653','39430','898-115-LR22']){
  await page.goto('/#/products?q='+q+'&country=CL');
  await expect(prior).toHaveCount(0);
 }
 await page.goto('/#/organization?q=2107-173-LE17&country=CL');
 await expect(prior).toBeVisible();
 await expect(current).toHaveCount(0);
 await page.goto('/#/organization?q=2107-173-LE17&country=US');
 await expect(prior).toHaveCount(0);
});
