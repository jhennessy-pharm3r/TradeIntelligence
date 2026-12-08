import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('Brazil wider register groups repeated rows without turning them into products '+width,async({page,context})=>{
 const out:string[]=[];
 await page.setViewportSize({width,height:900});
 await context.route('**/*',r=>{
  if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
  out.push(r.request().url());return r.abort();
 });
 const group=page.getByRole('region',{name:'Other Brazilian registrations filed under Stago Brasil'});
 await page.goto('/#/products?q=81457600001&country=BR');
 const row=group.getByRole('article',{name:'TriniCLOT Imidazole Buffer · registration 81457600001',exact:true});
 await expect(group.getByRole('article')).toHaveCount(1);
 await expect(row).toContainText('CSV physical line 67703');
 await expect(row).toContainText('CSV physical line 67704');
 await expect(row).toContainText('TCOAG IRELAND LIMITED');
 await expect(row).toContainText('BRASIL');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goto('/#/products?q=81457600015&country=BR');
 await expect(group).toContainText('Legal manufacturer: not stated on this row');
 await page.goto('/#/products?q=81457600076&country=BR');
 await expect(group).toHaveCount(0);
 await expect(page.getByRole('article',{name:'SthemO 301 · registration 81457600076'})).toBeVisible();
 await page.goto('/#/products?q=81457600001&country=CA');
 await expect(group).toHaveCount(0);
 expect(out).toEqual([]);
});
