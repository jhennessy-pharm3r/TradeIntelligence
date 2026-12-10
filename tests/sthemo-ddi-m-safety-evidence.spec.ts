import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('sthemO DDi M distinguishes one action and two official notices at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const region=page.getByRole('region',{name:'sthemO DDi M safety notice'});
 await page.goto('/#/products?q=sthemo+ddi+m');
 await expect(region.getByRole('article')).toHaveCount(2);
 await expect(region.getByText('REF 01234 · lot 275386 · action RC-26-0038',{exact:true})).toBeVisible();
 await expect(region.getByRole('article',{name:'Germany notice'}).getByText('2026-07-29')).toBeVisible();
 await expect(region.getByRole('article',{name:'Netherlands notice'}).getByText('2026-07-31')).toBeVisible();
 await region.getByText('How the device identifiers match',{exact:true}).click();
 await expect(region.getByText('3607450012347',{exact:true})).toBeVisible();
 await expect(region.getByText('03607450012347',{exact:true})).toBeVisible();
 await expect(region.getByRole('link',{name:/separate FDA record Z-1585-2026/})).toHaveAttribute('href',/id=218462$/);
 await expect(region.getByText(/REF 00515 with a different device ID/)).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 for(const [country,name,other] of [['DE','Germany','Netherlands'],['NL','Netherlands','Germany']]){
  await page.goto('/#/products?'+new URLSearchParams({q:'03607450012347',country}));
  await expect(region.getByRole('article',{name:name+' notice'})).toBeVisible();
  await expect(region.getByRole('article',{name:other+' notice'})).toHaveCount(0);
  await region.getByRole('link',{name:'Open this notice in Regulatory Exposure'}).click();
  await expect(page).toHaveURL(/#\/regulation\?/);
  await expect(region.getByRole('article')).toHaveCount(1);
  await expect(region.getByRole('article',{name:name+' notice'})).toBeVisible();
 }
 for(const route of ['products?q=00515','products?q=sthemo+ddi','products?country=US&q=01234','evidence?q=01234','products?record=gudid-03607450589894&q=01234']){
  await page.goto('/#/'+route);await expect(region).toHaveCount(0);
 }
});
