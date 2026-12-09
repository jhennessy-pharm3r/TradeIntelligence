import {expect,test} from '@playwright/test';

for(const width of [320,1440]){
 test(`shows two exact Taiwan lot matches with both European copies at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/trade?q=Taiwan%20notice%2050785&country=TW');
  const card=page.getByRole('region',{name:/Taiwan FDA affected imports/});
  const comparison=card.locator('details').filter({hasText:'Compare the matching lots in Switzerland and Denmark'});
  const button=comparison.locator('summary');
  await expect(button).toBeVisible();await button.press('Enter');
  await expect(comparison).toContainText('600 units were reported by Taiwan only');
  await expect(comparison.getByText(/matched in Taiwan notice 50785/)).toHaveCount(2);
  await expect(comparison.getByText(/272742.*matched in Taiwan/)).toBeVisible();
  await expect(comparison.getByText(/273230.*matched in Taiwan/)).toBeVisible();
  await expect(comparison.getByRole('listitem')).toHaveCount(9);
  await expect(comparison.getByRole('link')).toHaveCount(3);
  await comparison.getByRole('link',{name:'Compare Anvisa alert 5172'}).press('Enter');
  const brazil=page.getByRole('region',{name:/Anvisa alert 5172/});
  await expect(brazil).toContainText('registration 80102511286');
  await expect(brazil).toContainText('272627, 272742, 273170');
  await expect(brazil).toContainText('Only lot 272742');
  await expect(brazil).toContainText('Repeated attachment rows are not quantities');
  await expect(brazil).not.toContainText('600');
  await brazil.getByRole('link',{name:'Compare with Taiwan notice 50785'}).press('Enter');
  await expect(button).toBeVisible();
  await expect(brazil).toHaveCount(0);
  await expect(comparison).toContainText('not two shipment records');
  await page.goto('/#/trade?q=49657&country=TW');
  await expect(card).toContainText('373 affected units reported imported');
  await expect(button).toHaveCount(0);
  await page.goto('/#/trade?q=50785&country=CH');
  await expect(card).toHaveCount(0);
 });
}
