import {test,expect} from '@playwright/test';

for(const width of [320,1440])test('IKEM contract preserves case and price boundaries '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 const outbound:string[]=[],errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>{
  if(new URL(r.request().url()).origin==='http://127.0.0.1:4173')return r.continue();
  outbound.push(r.request().url());return r.abort();
 });
 const section=page.getByRole('region',{name:'IKEM: sthemO 301 purchase contract',exact:true});
 await page.goto('/#/products?country=CZ&q=DG-59018');
 await expect(section).toContainText('for one sthemO 301 analyzer');
 await expect(section).toContainText('CZK 1,950,000 excluding VAT');
 await expect(section).toContainText('CZK 11,500,000 excluding VAT; this amount is not included in the analyzer price');
 await expect(section).toContainText('does not establish a universal catalogue number or a UDI-DI');
 const audit=section.getByText('Original IKEM records',{exact:true});
 await audit.press('Enter');
 await expect(audit).toBeFocused();
 await expect(section.getByRole('link',{name:'Analyzer contract 31927348',exact:true})).toHaveAttribute('href','https://smlouvy.gov.cz/smlouva/31927348');
 await expect(section.getByRole('link',{name:'Separate supplies contract 31927352',exact:true})).toHaveAttribute('href','https://smlouvy.gov.cz/smlouva/31927352');
 await expect(section.getByRole('link',{name:'Annex 1, page 11: exact catalogue string'})).toHaveAttribute('href',/#page=11$/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 for(const hash of ['#/products?country=CZ&q=59018','#/products?country=CH&q=DG-59018','#/trade?country=CZ&q=IKEM']){
  await page.goto('/'+hash); await expect(section).toHaveCount(0);
 }
 await page.goto('/#/organization?country=CZ&q=31927348');
 await expect(section).toBeVisible();
 expect(outbound).toEqual([]);
 expect(errors).toEqual([]);
});
