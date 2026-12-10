import {test,expect} from '@playwright/test';
for(const width of [320,1440])test('US historical recall DIs preserve exact primary and catalogue-model-only roles '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 for(const [key,primary,physical,exact,unit] of [
  ['Z-0610-2019','03607450006001',50,false,null],
  ['Z-0737-2020','13607450006756',57,true,'03607450006759'],
  ['Z-0738-2020','03607450006780',58,true,null]
 ] as const){
  await page.goto('/#/regulation?country=US&q='+key);
  const c=page.getByRole('article',{name:'FDA '+key,exact:true});
  await expect(c).toBeVisible();
  const open=c.getByText('Check the U.S. device label record',{exact:true});
  await open.focus();await open.press('Enter');
  await expect(c.getByRole('link',{name:primary,exact:true})).toHaveAttribute('href',new RegExp(primary+'$'));
  await expect(c.locator('a[href*="Stago-catalogue-2024-English-version.pdf"]')).toHaveAttribute('href',new RegExp('#page='+physical+'$'));
  await expect(c.getByText(exact?/prints this primary device identifier/:/does not print this device identifier/)).toBeVisible();
  await expect(c.getByText('Not supplied',{exact:true})).toBeVisible();
  if(unit)await expect(c.getByText(unit,{exact:true})).toBeVisible();
  else await expect(c.getByText('Unit-of-use identifier on the same record',{exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
 for(const q of ['products?country=CA&q=RA-68488','products?country=US&q=Z-1699-2020','products?q=Z-0611-2019','evidence?country=US&q=Z-0738-2020','products?record=other&q=Z-0738-2020']){
  await page.goto('/#/'+q);
  await expect(page.getByText('Check the U.S. device label record',{exact:true})).toHaveCount(0);
 }
});
