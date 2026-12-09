import {test,expect} from '@playwright/test';

for(const width of [320,1440]){
 test(`Cook County links one exact equipment payment and preserves approval at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/organization?q=H25-76-002&country=US');
  const card=page.getByRole('region',{name:'Cook County: Quantra approval and equipment payment'});
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('$229,000');
  await expect(card).toContainText('$79,000 equipment payment');
  await expect(card).toContainText('2 proposed Quantra analyzers');
  await expect(card).toContainText('do not establish how many units were delivered or installed');
  await expect(card).not.toContainText('$27,870');
  const sources=card.getByText('Original records: approval, invoice and check',{exact:true});
  await sources.focus();
  await sources.press('Enter');
  await expect(card.getByRole('link')).toHaveCount(3);
  await expect(card.getByRole('link',{name:'Stamped board approval (new tab)'})).toHaveAttribute('href',/Finance-scan-Minutes\.pdf#page=11$/);
  await expect(card.getByRole('link',{name:'Invoice register record (new tab)'})).toHaveAttribute('href',/check_number=2166750&contract_number=H25-76-002$/);
  await expect(card.getByRole('link',{name:'Check register record (new tab)'})).toHaveAttribute('href',/check_number=2166750$/);
  await page.goto('/#/products?q=Quantra&country=US');
  await expect(card).toHaveCount(1);
  await expect(page.getByRole('region',{name:'Tarrant County: board-approved Quantra pricing'})).toHaveCount(1);
  await page.goto('/#/products?q=H25-76-002&country=CA');
  await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
  await expect(card).toHaveCount(0);
  await page.goto('/#/products?q=KT-0010&country=US');
  await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
  await expect(card).toHaveCount(0);
 });
}
