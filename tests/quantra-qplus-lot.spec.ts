import {test,expect} from '@playwright/test';

for(const width of [320,1440]){
 test(`QPlus physical-lot evidence keeps jurisdictions separate at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/products?q=3000000028');
  const reader=page.getByRole('region',{name:'Quantra QPlus: lot 3000000028'});
  await expect(reader.getByRole('article')).toHaveCount(2);
  await expect(reader.getByRole('article').filter({hasText:'MHLW Class II'})).toContainText('64 cartridges');
  const swiss=reader.getByRole('article').filter({hasText:'Swissmedic field notice'});
  await expect(swiss).not.toContainText('64 cartridges');
  await expect(swiss).toContainText('does not give a Swiss quantity');
  await page.goto('/#/products?q=KT-0010&country=CH');
  await expect(reader.getByRole('article')).toHaveCount(1);
  await expect(reader).not.toContainText('MHLW Class II');
  await reader.getByRole('link',{name:'Open the exact lot in Regulatory Exposure'}).click();
  await expect(page).toHaveURL(/regulation\?q=3000000028&country=CH/);
  await expect(reader.getByRole('article')).toHaveCount(1);
  await expect(swiss).toBeVisible();
  await swiss.getByText('Original sources and verification',{exact:true}).click();
  await expect(swiss.getByRole('link',{name:'Manufacturer field notice, PDF page 1'})).toHaveAttribute('href',/Vk_20210722_23\/documents\/3#page=1$/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.goBack();
  await expect(page).toHaveURL(/products\?q=KT-0010&country=CH/);
  await page.goto('/#/regulation?q=2-10130&country=CH');
  await expect(reader).toHaveCount(0);
 });
}

test('the separate FDA decision links to the two dated notices without assigning a lot to FDA',async({page})=>{
 await page.goto('/#/products?q=DEN180017&country=US');
 const decision=page.getByRole('region',{name:'Historical FDA De Novo decision'});
 await expect(decision).toBeVisible();
 const link=decision.getByRole('link',{name:'Compare separate Japan and Switzerland QPlus lot notices'});
 await link.focus();
 await link.press('Enter');
 await expect(page).toHaveURL(/regulation\?q=3000000028$/);
 const reader=page.getByRole('region',{name:'Quantra QPlus: lot 3000000028'});
 await expect(reader.getByRole('article')).toHaveCount(2);
 await expect(reader).toContainText('A manufacturer notice'.toLowerCase(),{ignoreCase:true});
 await expect(reader).toContainText('This does not show a shipment between the countries, a U.S. recall, or Swiss distribution.');
});
