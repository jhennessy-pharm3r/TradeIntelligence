import {test,expect} from '@playwright/test';
for(const width of [320,1440])test('qLabs product codes and roles stay scoped at '+width,async({page,baseURL})=>{
 await page.setViewportSize({width,height:900});
 const extra:string[]=[];
 await page.route('**/*',r=>{
  if(new URL(r.request().url()).origin===new URL(baseURL!).origin)return r.continue();
  extra.push(r.request().url());return r.abort();
 });
 const p=page.getByRole('region',{name:'qLabs FIB: registration and distribution sources',exact:true});
 await page.goto('/#/products?q=qLabs+FIB');
 await expect(p.getByRole('article')).toHaveCount(2);
 await expect(p.getByRole('article',{name:/Malaysia/}).getByRole('listitem')).toHaveCount(4);
 await expect(p.getByRole('article',{name:/Australia and New Zealand/}).getByRole('listitem')).toHaveCount(5);
 await expect(p.getByRole('link',{name:'Original Malaysian system record'})).toHaveAttribute('href',/id=88527/);
 await page.goto('/#/regulation?q=MBI92&country=MY');
 await expect(p.getByRole('article')).toHaveCount(1);
 await expect(p).toContainText('MBI92 is not listed in this one system entry');
 const a=p.getByRole('link',{name:'Compare the dated distributor brochure'});
 await a.press('Enter');
 await expect(page).toHaveURL(/q=MBI92&country=AU$/);
 await expect(p).toContainText('Docking station · MBI92');
 await expect(p.getByRole('link',{name:'Brochure, catalogue on page 2'})).toHaveAttribute('href',/#page=2$/);
 await page.goBack();
 await expect(a).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goto('/#/trade?q=qLabs+FIB&country=MY');await expect(p).toHaveCount(0);
 expect(extra).toEqual([]);
});
