import {test,expect} from '@playwright/test';
for(const width of [320,1440])test('Product 360 comparison links land on evidence and restore focus '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/products');
 const find=page.getByRole('navigation',{name:'Compare product records across countries',exact:true});
 const cases=[
  ['Taiwan licence and device ID for REF 00367','tw-registry-supplement-title'],
  ['Historical Canada and U.S. recalls','ca-us-historical-recall-title'],
  ['Staclot Protein S lot 273074','staclot-lot-title'],
 ] as const;
 for(const [name,target] of cases){
  const link=find.getByRole('link',{name,exact:true});
  await link.focus();await page.keyboard.press('Enter');
  const evidence=page.locator('#'+target);await expect(evidence).toBeVisible();
  await expect(evidence).toBeFocused();
  await expect(find).toHaveCount(0);
  await page.goBack();await expect(link).toBeFocused();
 }
 for(const hash of ['products?country=US','products?q=00367','regulation']){
  await page.goto('/#/'+hash);await expect(find).toHaveCount(0);
 }
});
