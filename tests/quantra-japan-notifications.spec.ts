import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('Japan notification numbers and roles stay separate from the QPlus recall '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 const external:string[]=[],errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>{
  if(new URL(r.request().url()).origin==='http://127.0.0.1:4173')return r.continue();
  external.push(r.request().url());return r.abort();
 });
 const panel=page.getByRole('region',{name:'Quantra cartridge notifications in Japan',exact:true});
 await page.goto('/#/products?q=Quantra&country=JP');
 await expect(panel.getByRole('article')).toHaveCount(2);
 const stat=panel.getByRole('article',{name:'Quantra QStat cartridge',exact:true});
 await expect(stat).toContainText('13B1X00161000026');
 await expect(stat).toContainText('13B1X00161000024');
 await expect(stat).toContainText('Heiwa Bussan Corporation');
 await expect(stat).toContainText('HemoSonics LLC');
 const open=stat.getByText('Original QStat insert',{exact:true});
 await open.press('Enter');
 await expect(open).toBeFocused();
 await expect(stat.getByRole('link',{name:'PMDA page 2: local entity and manufacturer',exact:true})).toHaveAttribute('href',/000026_A_01_09#page=2$/);
 await expect(panel.getByRole('article',{name:'Quantra QPlus cartridge',exact:true})).toContainText('13B1X00161000025');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goto('/#/regulation?q=13B1X00161000026&country=JP');
 await expect(panel.getByRole('article')).toHaveCount(1);
 await page.goto('/#/regulation?q=3000000028&country=JP');
 await expect(panel).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Quantra QPlus: lot 3000000028',exact:true})).toBeVisible();
 await page.goto('/#/products?q=13B1X00161000026&country=US');
 await expect(panel).toHaveCount(0);
 expect(external).toEqual([]);
 expect(errors).toEqual([]);
});
