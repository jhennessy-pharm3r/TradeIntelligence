import {test,expect} from '@playwright/test';
for(const width of [320,1440])test('Malaysia Tcoag record scopes stay separate at '+width,async({page,baseURL})=>{
 await page.setViewportSize({width,height:900});
 const unwanted:string[]=[];
 page.on('pageerror',e=>unwanted.push(e.message));
 await page.route('**/*',request=>{
  if(new URL(request.request().url()).origin===new URL(baseURL!).origin)return request.continue();
  unwanted.push(request.request().url());return request.abort();
 });
 const a=page.getByRole('region',{name:'Tcoag registration scope in Malaysia',exact:true});
 await page.goto('/#/products?q=T1202&country=MY');
 await expect(a.getByRole('article')).toHaveCount(2);
 await expect(a).toContainText('T1202 is not listed in this family entry');
 await expect(a).toContainText('2023-07-01');
 await a.getByText('Identifiers and original source for the DT100 system',{exact:true}).press('Enter');
 await expect(a.getByRole('link',{name:'Page 2, row 11'})).toHaveAttribute('href',/#page=2$/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goto('/#/regulation?q=T1212&country=MY');
 await expect(a.getByRole('article')).toHaveCount(1);
 await expect(a).toContainText('TriniCLOT aPTT S 5 mL');
 await page.goto('/#/products?q=T1202&country=US');
 await expect(a).toHaveCount(0);
 expect(unwanted).toEqual([]);
});
