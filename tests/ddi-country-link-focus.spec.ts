import {expect,test} from '@playwright/test';

for(const width of [320,1440]){
 test(`D-Di cross-market links focus the destination and restore the exact opener via Back at ${width}`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/trade?q=50785&country=TW');
  const taiwan=page.getByRole('region',{name:/Taiwan FDA affected imports/});
  const brazil=page.getByRole('region',{name:/Anvisa alert 5172/});
  const disclosure=taiwan.getByText('Compare the matching lots in Switzerland and Denmark',{exact:true});
  const opener=taiwan.getByRole('link',{name:'Compare Anvisa alert 5172',exact:true});
  await disclosure.press('Enter');
  await opener.press('Enter');
  await expect(page).toHaveURL(/regulation\?q=80102511286&country=BR$/);
  await expect(brazil.getByRole('heading',{level:2})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(brazil.getByText('Brazilian source and reported distribution',{exact:true})).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/trade\?q=50785&country=TW$/);
  await expect(opener).toBeFocused();
  await expect(taiwan.getByText(/600 affected units reported imported/)).toBeVisible();
  await page.goForward();
  await expect(brazil.getByRole('heading',{level:2})).toBeFocused();
  const reverse=brazil.getByRole('link',{name:'Compare with Taiwan notice 50785',exact:true});
  await reverse.press('Enter');
  await expect(taiwan.getByRole('heading',{level:2})).toBeFocused();
  await page.goBack();
  await expect(reverse).toBeFocused();
  await page.goBack();
  await expect(opener).toBeFocused();
  await page.goForward();
  await expect(brazil.getByRole('heading',{level:2})).toBeFocused();
  await page.goForward();
  await expect(taiwan.getByRole('heading',{level:2})).toBeFocused();
  await page.goto('/#/overview');
  await page.goto('/#/regulation?q=80102511286&country=BR');
  await expect(brazil.getByRole('heading',{level:2})).not.toBeFocused();
 });
}
