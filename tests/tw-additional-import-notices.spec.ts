import {expect,test} from '@playwright/test';
for(const width of [320,1440])test('three more Taiwan affected imports retain dates, units and exact licence links '+width,async({page,baseURL})=>{
 await page.setViewportSize({width,height:900});
 const outbound:string[]=[];
 await page.route('**/*',r=>{if(new URL(r.request().url()).origin===new URL(baseURL!).origin)return r.continue();outbound.push(r.request().url());return r.abort()});
 await page.goto('/#/trade?country=TW');
 const index=page.getByRole('complementary',{name:'Other Taiwan FDA affected-import notices'});
 await index.getByText('Other Taiwan FDA affected-import notices',{exact:true}).press('Enter');
 await index.getByRole('link',{name:/STA Owren Koller/}).press('Enter');
 const notices=page.getByRole('region',{name:'Taiwan affected-import evidence by notice'});
 await expect(notices.getByRole('article')).toHaveCount(1);
 await expect(notices).toContainText('10 affected units reported imported');
 await notices.getByText('Identity, permit and original evidence',{exact:true}).press('Enter');
 await expect(notices).toContainText('10 are reagent units, not analyzers');
 await notices.getByRole('link',{name:'Read the separately filed Taiwan licence'}).press('Enter');
 const snapshot=page.getByRole('region',{name:'Taiwan FDA: Stago licence and device snapshot'});
 await expect(snapshot).toContainText('13607450003601');
 await snapshot.getByRole('link',{name:'Open affected-import evidence only for REF 00360'}).press('Enter');
 await expect(notices).toContainText('10 affected units reported imported');
 await page.goto('/#/regulation?country=TW&q=00527');
 await expect(notices.getByRole('article')).toHaveCount(1);
 await expect(notices).toContainText('17 affected units reported imported');
 await expect(notices).toContainText('3 February 2026');
 await page.goto('/#/products?country=TW&q=00239');
 await expect(notices).toContainText('2 affected boxes reported imported');
 await notices.getByText('Identity, permit and original evidence',{exact:true}).press('Enter');
 await expect(notices).toContainText('Basic DI from later UDI snapshot: 03607450002393');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 for(const hash of ['#/products?country=TW&q=00516','#/trade?country=US&q=00527']){
  await page.goto(hash);await expect(notices).toHaveCount(0);
 }
 expect(outbound).toEqual([]);
});
