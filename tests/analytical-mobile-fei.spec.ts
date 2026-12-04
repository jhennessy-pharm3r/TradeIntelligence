import {expect,test,type Locator} from '@playwright/test';
import {readFileSync} from 'node:fs';

async function textBox(locator:Locator){
 return locator.evaluate(value=>{
  const range=document.createRange();
  range.selectNodeContents(value);
  const pieces=[...range.getClientRects()].filter(r=>r.width&&r.height);
  const box=value.getBoundingClientRect();
  return {lines:new Set(pieces.map(r=>Math.round(r.top))).size,width:box.width,
    fits:pieces.every(r=>r.left>=box.left-1&&r.right<=box.right+1),pageWidth:document.documentElement.scrollWidth};
 });
}

for(const width of [320,390,1440])test('reported FEI fits compact FDA directory rows without changing other fields '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const key='registration-index-0340',fei='3003943960';
 await page.goto('/#/products?country=US&at-stago-registration-directory-search='+key);
 const table=page.getByRole('region',{name:'Reviewed upstream registration combinations'});
 const row=table.locator('[data-analytical-row]');
 await expect(row).toHaveCount(1);
 const value=row.getByText(fei,{exact:true});
 const measured=await textBox(value);
 expect(measured).toMatchObject({lines:1,fits:true,pageWidth:width});

 const firm=row.getByRole('cell').filter({has:page.getByText('Registration establishment',{exact:true})});
 await expect(firm).toContainText('TCOAG DEUTSCHLAND GMBH');
 const label=firm.getByText('Registration establishment',{exact:true});
 const [firmTracks,feiDisplay]=await Promise.all([
  firm.evaluate(cell=>getComputedStyle(cell).gridTemplateColumns),
  value.evaluate(cell=>getComputedStyle(cell.parentElement!).display),
 ]);
 if(width<691){
  expect(feiDisplay).toBe('grid');
  await expect(label).toBeVisible();
  // The neighboring long label remains on the original 6.4rem track.
  const rem=await page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize));
  expect(parseFloat(firmTracks)).toBeCloseTo(6.4*rem,1);
 }else{
  expect(feiDisplay).toBe('table-cell');
  await expect(label).toBeHidden();
 }

 const jsonEvent=page.waitForEvent('download');
 await table.getByRole('button',{name:'Export table JSON',exact:true}).click();
 const json=JSON.parse(readFileSync((await (await jsonEvent).path())!,'utf8'));
 expect(json.row_count).toBe(1);
 expect(json.rows[0].values.fei).toBe(fei);
 expect(json.rows[0].detail_route).toBe('#/organization?country=US&record=fda-facility-'+fei);

 if(width<691){
  const firmValue=firm.locator('span').last();
  await firmValue.evaluate(el=>{el.textContent='W'.repeat(80);});
  const wrapped=await textBox(firmValue);
  expect(wrapped.lines).toBeGreaterThan(1);
  expect(wrapped).toMatchObject({fits:true,pageWidth:width});
 }
 const opener=row.getByRole('link',{name:new RegExp('^Open exact FDA filing evidence for '+fei)});
 await opener.focus();
 await expect(opener).toBeFocused();
});
