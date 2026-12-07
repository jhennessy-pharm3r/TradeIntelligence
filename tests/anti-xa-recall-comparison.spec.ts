import {test,expect} from '@playwright/test';

for(const width of [320,1440]){
 test(`recall comparison keeps source dates, list counts and exact links separate at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/products?q=RA-77769');
  const panel=page.getByRole('region',{name:'STA Liquid Anti-Xa recall records'});
  await expect(panel.getByRole('article')).toHaveCount(5);
  await expect(panel.getByRole('link',{name:/Open FDA recall/})).toHaveCount(4);
  await expect(panel).toContainText('published 2025-07-25');
  await expect(panel).toContainText('FDA posted 2025-08-28');
  await expect(panel.getByRole('article').filter({hasText:'58104'})).toContainText('leaves the catalogue-number field blank');
  await expect(panel.getByRole('article').filter({hasText:'59004'})).toContainText('not named in the four reviewed FDA records');
  const country=page.getByLabel('Evidence jurisdiction');
  await country.selectOption('US');
  await expect(panel.getByRole('article')).toHaveCount(4);
  await expect(panel.getByText('STA Satellite Max',{exact:false})).toHaveCount(0);
  await expect(panel.getByRole('link',{name:/Health Canada RA-77769/})).toHaveCount(0);
  await country.selectOption('CA');
  await expect(panel.getByRole('article')).toHaveCount(5);
  await expect(panel.getByRole('link',{name:/Open FDA recall/})).toHaveCount(0);
  await panel.getByRole('link',{name:'Open these recall records in Regulatory Exposure'}).click();
  await expect(page).toHaveURL(/regulation\?q=RA-77769&country=CA$/);
  await expect(panel.getByRole('article')).toHaveCount(5);
  await panel.getByText('Source verification',{exact:true}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.goBack();
  await expect(page).toHaveURL(/products\?q=RA-77769&country=CA$/);
  await page.goto('/#/products?q=59004&country=US');
  await expect(panel).toHaveCount(0);
 });
}

test('FDA facility recall event links to the separate comparison without adding counts',async({page})=>{
 await page.goto('/#/organization?country=US&record=fda-facility-2245451');
 const evidence=page.getByRole('region',{name:'FDA device recall records for this FEI'});
 await expect(evidence).toContainText('7 product recall records under 4 reported FDA event IDs');
 await evidence.getByText('FDA event 97287 · 4 product records',{exact:true}).click();
 await expect(evidence.getByRole('list',{name:'Product recall records for event 97287'}).getByRole('listitem')).toHaveCount(4);
 const link=evidence.getByRole('link',{name:'Compare this event with Health Canada RA-77769'});
 await link.press('Enter');
 await expect(page).toHaveURL(/regulation\?q=RA-77769$/);
 await expect(page.getByRole('region',{name:'STA Liquid Anti-Xa recall records'}).getByRole('article')).toHaveCount(5);
});
