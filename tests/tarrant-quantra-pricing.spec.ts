import {test,expect} from '@playwright/test';

for(const width of [320,1440]){
 test(`Tarrant one board action and exact source locators at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/organization?q=1303250&country=US');
  const card=page.getByRole('region',{name:'Tarrant County: board-approved Quantra pricing'});
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('HemoSonics, LLC');
  await expect(card).toContainText('$1,578,475 over 3 years');
  await expect(card).toContainText('approval, not signing');
  const orders=await page.locator('#tarrant-quantra-title').evaluate(el=>Boolean(el.compareDocumentPosition(document.getElementById('dashboard-heading')!)&Node.DOCUMENT_POSITION_FOLLOWING));
  expect(orders).toBe(true);
  await card.getByText('Original records: agenda and approved action',{exact:true}).click();
  await expect(card.getByRole('link',{name:'Approved board action in the minutes (new tab)'})).toHaveAttribute('href','https://www.jpshealthnet.org/sites/default/files/2025-08/Board-of-Managers-meeting-minutes-May-8-2025.pdf#page=3');
  await expect(card.getByRole('link')).toHaveCount(3);
 });
}

test('Quantra family crosslinks to the same approval without claiming cartridges, Canada, or another order',async({page})=>{
  const card=page.getByRole('region',{name:'Tarrant County: board-approved Quantra pricing'});
  await page.goto('/#/products?q=Quantra&country=US');
  await expect(card).toHaveCount(1);
  await page.goto('/#/products?q=1303250&country=CA');
  await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
  await expect(card).toHaveCount(0);
  await page.goto('/#/products?q=KT-0010&country=US');
  await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
  await expect(card).toHaveCount(0);
});
