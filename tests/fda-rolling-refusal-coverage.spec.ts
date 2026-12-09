import {test,expect} from '@playwright/test';
for(const width of [320,1440])test('November refusal snapshot stays separate from the existing finding and earlier archive at '+width,async({page,baseURL})=>{
 await page.setViewportSize({width,height:900});
 const unwanted:string[]=[];
 page.on('pageerror',e=>unwanted.push(e.message));
 await page.route('**/*',r=>{
   if(new URL(r.request().url()).origin===new URL(baseURL!).origin)return r.continue();
   unwanted.push(r.request().url());return r.abort();
 });
 await page.goto('/#/trade?country=US');
 const box=page.getByRole('region',{name:'What the FDA records cover'});
 const newer=box.getByText('November 2026 FDA refusal snapshot',{exact:true});
 await newer.press('Enter');
 await expect(box).toContainText('109,459 distinct refusal lines');
 await expect(box).toContainText('November 22, 2026');
 await expect(box).toContainText('60 fewer');
 await expect(box.getByText('Original FDA Refusal Archives audit (2011–2013)',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 const known=box.getByRole('link',{name:'existing Tcoag Ireland refusal',exact:true});
 await expect(known).toHaveAttribute('href',/record=fda-refusal-line-ca5a98fe036e92e7ea23/);
 await known.click(); await expect(page).toHaveURL(/record=fda-refusal-line-ca5a98fe036e92e7ea23/);
 await expect(newer).toHaveCount(0);
 await page.goto('/#/trade?country=IE');await expect(newer).toHaveCount(0);
 expect(unwanted).toEqual([]);
});
