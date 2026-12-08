import {expect,test} from '@playwright/test';
for(const width of [320,1440])test('related Free Protein S source copies and Colombia hold '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 const external:string[]=[];
 await context.route('**/*',route=>{
  if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
  external.push(route.request().url());return route.abort();
 });
 const base=page.getByRole('region',{name:'STA Liatest Free Protein S safety records'});
 const other=page.getByRole('region',{name:'Other source notices and scope'});
 await page.goto('/#/products?q=Free%20Protein%20S');
 await expect(base.getByRole('article')).toHaveCount(4);
 await other.getByText('Ireland HPRA · RIS-25-0064',{exact:true}).press('Enter');
 await expect(other).toContainText('the source PDF covers both kit sizes');
 const country=page.getByLabel('Evidence jurisdiction');
 await country.selectOption('CO');
 await expect(base.getByRole('article')).toHaveCount(0);
 await expect(other.getByText(/Ireland HPRA/)).toHaveCount(0);
 await other.getByText('Colombia INVIMA · 39-2026',{exact:true}).press('Enter');
 await expect(other).toContainText('reverses those references');
 await expect(other).toContainText('actual importer and affected Colombian lots are unverified');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goto('/#/regulation?q=00516&country=CO');
 await expect(base).toHaveCount(0);
 await page.goto('/#/regulation?q=RIS-25-0064&country=RO');
 await expect(other.getByText('Romania ANMDMR · RIS-25-0064',{exact:true})).toBeVisible();
 expect(external).toEqual([]);
});
