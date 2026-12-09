import {test,expect} from '@playwright/test';
for(const width of [320,1440])test('Tcoag reagent record and U.S. end date are distinct at '+width,async({page,baseURL})=>{
 await page.setViewportSize({width,height:900});
 const bad:string[]=[];
 page.on('pageerror',e=>bad.push(e.message));
 await page.route('**/*',r=>{
   if(new URL(r.request().url()).origin===new URL(baseURL!).origin)return r.continue();
   bad.push(r.request().url());return r.abort();
 });
 const body=page.getByRole('region',{name:'Tcoag reagent label records',exact:true});
 await page.goto('/#/products?q=T1202&country=US');
 await expect(body.getByRole('article')).toHaveCount(1);
 await expect(body).toContainText('2024-12-14');
 await expect(body).toContainText('2026-01-07');
 await expect(body).toContainText('Explicitly null in the original record');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await body.getByText('Audit the original record',{exact:true}).press('Enter');
 await expect(body.getByRole('link',{name:'Open original by public record key (new tab)'})).toBeVisible();
 await page.goto('/#/products?q=T1201&country=US');
 await expect(body).not.toContainText('2024-12-14');
 await expect(body).toContainText('In Commercial Distribution');
 await page.goto('/#/products?q=T1202&country=BR');
 await expect(body).toHaveCount(0);
 expect(bad).toEqual([]);
});
