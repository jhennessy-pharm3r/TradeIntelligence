import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('2013 Taiwan VWF:Ag customer stock is linked but not counted as imports '+width,async({page,baseURL})=>{
 await page.setViewportSize({width,height:900});
 const outbound:string[]=[];
 const origin=new URL(baseURL!).origin;
 await page.route('**/*',r=>{if(new URL(r.request().url()).origin===origin)return r.continue();outbound.push(r.request().url());return r.abort()});
 const reader=page.getByRole('region',{name:'Taiwan FDA: STA Liatest VWF:Ag customer stock notice'});
 await page.goto('/#/regulation?country=TW&q=00518');
 await expect(reader).toContainText('One kit was reported with a customer');
 await expect(reader).toContainText('did not name the customer or give an import total');
 await reader.getByText('Original notice and later licence evidence',{exact:true}).press('Enter');
 await expect(reader.getByRole('link',{name:/original PDF/})).toHaveAttribute('href',/f636696454592848151#page=1$/);
 await expect(reader).toContainText('does not print a device identifier');
 await reader.getByRole('link',{name:'Read the later filed Taiwan licence'}).press('Enter');
 const snapshot=page.getByRole('region',{name:'Taiwan FDA: Stago licence and device snapshot'});
 await expect(snapshot).toContainText('03607450005189');
 await snapshot.getByRole('link',{name:'Open the separately dated customer-stock notice for REF 00518'}).press('Enter');
 await expect(reader).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 for(const hash of ['#/trade?country=TW&q=00518','#/products?country=TW&q=00239','#/products?country=TW&q=01191']){
  await page.goto(hash);await expect(reader).toHaveCount(0);
 }
 expect(outbound).toEqual([]);
});
