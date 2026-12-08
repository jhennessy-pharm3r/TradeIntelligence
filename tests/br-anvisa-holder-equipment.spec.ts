import {expect,test} from '@playwright/test';
for(const width of [320,1440])test('Brazil exact sthemO registration roles and IDs stay separate '+width,async({page,context})=>{
 const outbound:string[]=[];
 await page.setViewportSize({width,height:900});
 await context.route('**/*',r=>{
  if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
  outbound.push(r.request().url());return r.abort();
 });
 const panel=page.getByRole('region',{name:'Brazil supporting equipment evidence'});
 const rows=panel.getByRole('region',{name:'Reviewed Anvisa registration rows'});
 await page.goto('/#/products?q=SthemO&country=BR');
 await expect(rows.getByRole('article')).toHaveCount(2);
 await expect(rows.getByRole('article',{name:'SthemO 201 · registration 81457600075'})).toContainText('CSV physical line 39420');
 const sthemo=rows.getByRole('article',{name:'SthemO 301 · registration 81457600076'});
 await expect(sthemo).toContainText('CSV physical line 39421');
 await expect(sthemo).toContainText('STAGO BRASIL COMERCIO');
 await expect(sthemo).toContainText('DIAGNOSTICA STAGO S.A.S');
 await expect(sthemo.locator('time')).toHaveAttribute('datetime','2025-12-01');
 await expect(sthemo.getByText(/59018|59032/)).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goto('/#/products?q=81457600076&country=BR');
 await expect(rows.getByRole('article')).toHaveCount(1);
 await page.goto('/#/products?q=81457600076&country=CZ');
 await expect(rows).toHaveCount(0);
 expect(outbound).toEqual([]);
});
