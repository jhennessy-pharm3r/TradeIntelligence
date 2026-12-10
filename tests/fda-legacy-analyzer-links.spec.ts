import {test,expect} from '@playwright/test';

for(const width of [320,1440])test('exact historical FDA analyzer references stay distinct '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 for(const [id,date,physical,related] of [
  ['K962674','1996-07-23',1,['K942117']],
  ['K964718','1997-05-23',4,['K942117','K961579']]
 ] as const){
  await page.goto('/#/products?country=US&q='+id);
  const row=page.getByRole('region',{name:'Historical FDA decision '+id,exact:true});
  await expect(row).toBeVisible();
  await expect(page.getByText(/No selected FDA 510\(k\) decisions match this search/)).toHaveCount(0);
  await expect(row.getByText(date,{exact:true})).toBeVisible();
  await expect(row.getByRole('link',{name:'Open FDA decision '+id})).toHaveAttribute('href',new RegExp('ID='+id+'$'));
  await expect(row.getByRole('link',{name:'Open the filed summary, page '+physical})).toHaveAttribute('href',new RegExp(id+'[.]pdf#page='+physical+'$'));
  await expect(row.getByRole('listitem')).toHaveCount(related.length);
  for(const id of related)await expect(row.getByRole('link',{name:new RegExp(id+':')})).toHaveAttribute('href',new RegExp('ID='+id+'$'));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
 for(const route of ['products?country=CA&q=K962674','products?q=K955040','products?q=K96267','regulation?q=K964718','products?record=existing&q=K964718']){
  await page.goto('/#/'+route);
  await expect(page.getByRole('region',{name:/^Historical FDA decision K96/})).toHaveCount(0);
 }
});
