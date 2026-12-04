import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

for(const width of [320,1440])test('Italy supporting details require one exact filed identifier and source cohort '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 const outbound:string[]=[];
 await context.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.hostname==='127.0.0.1')return r.continue();
  outbound.push(u.href);return r.abort();
 });
 const left='1/2294393',right='1/2172798';
 const id=(reg:string)=>'italy-rdm:'+reg;
 const obs=(reg:string)=>'at-products-observation='+encodeURIComponent(id(reg));
 const root='/#/products?country=IT';
 const scope=root+'&at-products-cohort=italy&q=ST+GENESIA';
 const panel=page.getByRole('region',{name:'Product identity and registration evidence',exact:true});
 const table=panel.getByRole('region',{name:'Italy · Ministry of Health register',exact:true});
 const rows=table.locator('[data-analytical-row]');
 const detail=panel.getByRole('article',{name:'ST GENESIA',exact:true});
 const rowIds=async()=>new Set(await rows.evaluateAll(elements=>elements.map(el=>el.getAttribute('data-analytical-row'))));
 const read=async(format:'JSON'|'CSV')=>{const p=page.waitForEvent('download');await table.getByRole('button',{name:'Export table '+format,exact:true}).click();return readFileSync((await(await p).path())!,'utf8');};
 const exactLink=table.getByRole('link',{name:'Read source details for '+left,exact:true});
 await page.goto(scope);
 await expect(rows).toHaveCount(2);
 await expect(detail).toHaveCount(0);
 expect(await rowIds()).toEqual(new Set([id(left),id(right)]));
 await context.setOffline(true);
 const before=await read('JSON'), beforeCsv=await read('CSV');
 expect(beforeCsv).toContain(left);expect(beforeCsv).toContain(right);
 const exportRows=JSON.parse(before).rows;
 expect(exportRows.map((r:{row_id:string})=>r.row_id).sort()).toEqual([id(left),id(right)].sort());
 const exact=exportRows.find((r:{row_id:string})=>r.row_id===id(left)).detail_route;
 expect(exact).toBe('#/products?country=IT&at-products-cohort=italy&'+obs(left));
 await exactLink.press('Enter');
 await expect(detail).toBeFocused();
 await expect(detail).toContainText('Exact source identifier'+left);
 await expect(detail).not.toContainText(right);
 await page.goBack();
 await expect(exactLink).toBeFocused();
 await page.goForward();
 await expect(detail).toBeFocused();
 await expect(rows).toHaveCount(2);

 // Failure must not choose whichever competing ID happens to be first.
 const invalid=[
  scope+'&'+obs(left)+'&'+obs(right),scope+'&'+obs(right)+'&'+obs(left),
  scope+'&'+obs(left)+'&'+obs(left),
  scope+'&at-products-cohort=brazil&'+obs(left),
  scope+'&at-products-cohort=italy&'+obs(left),
  root+'&q=ST+GENESIA&'+obs(left),
  scope+'&'+obs(left)+'?invalid',
  root+'&at-products-cohort=italy&'+obs(left)+'&q=ST+GENESIA?invalid&'+obs(right),
  root+'&q=ST+GENESIA?invalid&at-products-cohort=italy&'+obs(left),
  scope+'&'+obs(left.slice(0,-1)),
 ];
 for(const hash of invalid){
  await page.goto(hash);
  await expect(page).toHaveURL(hash);
  await expect(rows).toHaveCount(2);
  await expect(detail).toHaveCount(0);
  expect(await rowIds()).toEqual(new Set([id(left),id(right)]));
 }
 expect(await read('JSON')).toBe(before);
 expect(await read('CSV')).toBe(beforeCsv);

 // A correctly typed locator alone cannot reopen a row suppressed by table search.
 const filtered=scope+'&at-product-italy-search=2172798&'+obs(left);
 await page.goto(filtered);
 await expect(rows).toHaveCount(1);
 expect(await rowIds()).toEqual(new Set([id(right)]));
 await expect(detail).toHaveCount(0);
 await page.goto('/'+exact);
 await expect(detail).toBeFocused();
 await expect(detail).toContainText('Exact source identifier'+left);
 expect(outbound).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
