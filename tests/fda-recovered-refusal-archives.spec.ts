import {test,expect} from '@playwright/test';
for(const width of [320,1440])test('new national refusal archives are available without rewriting old receipts at '+width,async({page,baseURL})=>{
 await page.setViewportSize({width,height:900});
 const unexpected:string[]=[];
 page.on('pageerror',e=>unexpected.push(e.message));
 await page.route('**/*',r=>{
    if(new URL(r.request().url()).origin===new URL(baseURL!).origin)return r.continue();
    unexpected.push(r.request().url());return r.abort();
 });
 const title=page.getByText('Recovered FDA national refusal archives: 2014–2023',{exact:true});
 await page.goto('/#/trade?country=US'); await title.press('Enter');
 const box=page.getByRole('region',{name:'What the FDA records cover'});
 await expect(box).toContainText('90,182 distinct refusal lines');
 await expect(box).toContainText('76,819 distinct refusal lines');
 await expect(box).toContainText('All 360 earlier France, Ireland and Germany country-month counts agreed');
 await expect(box).toContainText('4 of 6 attempted archive groups replayed');
 await expect(box.getByText('November 2026 FDA refusal snapshot',{exact:true})).toBeVisible();
 await box.getByText('Earlier archives and the six-file screen',{exact:true}).press('Enter');
 await expect(box).toContainText('565,620 distinct refusal lines');
 await expect(box.getByRole('link',{name:'FDA source 2002-2006'})).toBeVisible();
 await expect(box).not.toContainText('Milenia Biotec');

 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goto('/#/trade?country=IE'); await expect(title).toHaveCount(0);
 await page.goto('/#/organization?country=US'); await expect(title).toHaveCount(0);
 expect(unexpected).toEqual([]);
});
