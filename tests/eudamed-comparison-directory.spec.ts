import {expect,test} from '@playwright/test';
const entries=[
 ['sthemO catalogue conflict','Catalogue references in EUDAMED'],
 ['Tcoag EU and U.S. records','Tcoag device identifiers across registers'],
 ['Quantra analyzer and accessories','Quantra analyzer, viewer and accessories in EUDAMED'],
 ['STA Compact Max and R Max versions','STA Compact Max and STA R Max device versions'],
] as const;
for(const width of [320,1440])test('EU comparison shortcuts open exact records and restore focus at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/products');
 const directory=page.getByRole('navigation',{name:'Compare EU device identifiers'});
 await expect(directory.getByRole('link')).toHaveCount(4);
 for(const [label,title] of entries){
  const link=directory.getByRole('link',{name:label,exact:true});
  await link.focus();
  await link.press('Enter');
  await expect(page).toHaveURL(/\?q=/);
  expect(new URL(page.url()).hash).not.toContain('country=');
  const heading=page.getByRole('heading',{name:title,exact:true});
  await expect(heading).toBeFocused();
  await expect(directory).toHaveCount(0);
  await page.goBack();
  await expect(link).toBeFocused();
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 for(const hash of ['products?country=CA','products?q=59032','products?country=US&record=gudid-03607450589894','evidence','regulation']){
  await page.goto('/#/'+hash);
  await expect(directory).toHaveCount(0);
 }
});
