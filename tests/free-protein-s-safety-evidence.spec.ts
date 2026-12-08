import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('Free Protein S source scopes stay separate on '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 const outbound:string[]=[],errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>{
  if(new URL(r.request().url()).origin==='http://127.0.0.1:4173')return r.continue();
  outbound.push(r.request().url());return r.abort();
 });
 const panel=page.getByRole('region',{name:'STA Liatest Free Protein S safety records',exact:true});
 const scope=page.getByLabel('Evidence jurisdiction');
 await page.goto('/#/products?q=STA%20Liatest%20Free%20Protein%20S');
 await expect(panel.getByRole('article')).toHaveCount(4);
 await expect(panel.getByText('Four exact lot and device-identifier matches.',{exact:true})).toBeVisible();
 const fda=panel.getByRole('article',{name:'FDA',exact:true});
 await expect(fda).toContainText('369 as quantity in commerce for the complete record');
 const disclosure=fda.getByText('4 listed lots in this view',{exact:true});
 await disclosure.press('Enter');
 await expect(disclosure).toBeFocused();
 await expect(fda.getByText('REF 00516 · lot 273426',{exact:true})).toBeVisible();
 await expect(fda.getByText('REF 00527',{exact:false})).toHaveCount(0);
 await scope.selectOption('NL');
 await expect(panel.getByRole('article')).toHaveCount(1);
 const igj=panel.getByRole('article',{name:'Dutch IGJ',exact:true});
 await expect(igj).toContainText('11 listed lots in this view');
 await expect(igj.getByRole('link')).toHaveAttribute('href',/#page=1$/);
 await panel.getByRole('link',{name:'Open these safety records in Regulatory Exposure'}).click();
 await expect(page).toHaveURL(/#\/regulation.*country=NL/);
 await expect(igj).toBeVisible();
 await scope.selectOption('GB');
 await expect(panel.getByRole('article')).toHaveCount(1);
 await expect(panel).toContainText('Official index only');
 await expect(panel.getByText(/listed lot/)).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goto('/#/regulation?q=00527&country=US');
 await expect(panel).toHaveCount(0);
 expect(outbound).toEqual([]); expect(errors).toEqual([]);
});
