import {test,expect} from '@playwright/test';

for(const width of [320,1440]){
 test(`Cook County Stago contract history uses independent scopes at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/organization?q=H18-25-043&country=US');
  const reader=page.getByRole('region',{name:'Cook County Health: historical Stago procurement'});
  const old=reader.getByRole('article',{name:/H18-25-043/});
  const newer=reader.getByRole('article',{name:/H23-25-117/});
  const quantra=page.getByRole('region',{name:'Cook County: Quantra approval and equipment payment'});
  await expect(old).toHaveCount(1);
  await expect(newer).toHaveCount(0);
  await expect(quantra).toHaveCount(0);
  await expect(old).toContainText('$1,758,084.28');
  await expect(old).toContainText('81 checks match');
  await expect(old).toContainText('11 checks also list invoices outside');
  const disclosure=old.getByText('Budget lines, invoice offices and original records',{exact:true});
  await disclosure.focus();
  await disclosure.press('Enter');
  await expect(old.getByRole('link')).toHaveCount(4);
  await expect(old).toContainText('$882,927.40');
  await expect(old).toContainText('$870,156.88');
  await expect(old).toContainText('Cermak Health Services (4)');
  await expect(old.getByRole('link',{name:'Exact-contract invoice register (new tab)'})).toHaveAttribute('href',/contract_number=H18-25-043$/);
  const compare=reader.getByRole('link',{name:'Compare both historical Stago contracts'});
  await compare.focus();
  await compare.press('Enter');
  await expect(page).toHaveURL(/q=Cook(?:%20|\+)County(?:%20|\+)Health(?:%20|\+)Stago/);
  await expect(old).toHaveCount(1);
  await expect(newer).toHaveCount(1);
  await expect(quantra).toHaveCount(0);
  await expect(newer).toContainText('$900,000.00');
  await expect(newer).toContainText('pending compliance review');
  await expect(newer).toContainText('0 invoice rows. That does not establish no payments.');
  await page.goBack();
  await expect(old).toHaveCount(1);
  await expect(newer).toHaveCount(0);
  await page.goto('/#/organization?q=H23-25-117&country=US');
  await expect(newer).toHaveCount(1);
  await expect(old).toHaveCount(0);
  const laterDisclosure=newer.getByText('Original records: request, board minutes, compliance and invoice search',{exact:true});
  await laterDisclosure.focus();
  await laterDisclosure.press('Enter');
  await expect(newer.getByRole('link')).toHaveCount(4);
  await expect(newer.getByRole('link',{name:'Board minutes, PDF page 2 (new tab)'})).toHaveAttribute('href',/09-29-23-Board-Scan-Minutes.pdf#page=2$/);
  await page.goto('/#/organization?q=Cook%20County%20Health&country=US');
  await expect(reader).toHaveCount(1);
  await expect(quantra).toHaveCount(1);
  for(const route of ['/organization?q=H23-25-117&country=CA','/products?q=H18-25-043&country=US','/organization?q=H25-76-002&country=US','/organization?q=Cermak&country=US','/organization?q=H18-25&country=US']){
   await page.goto('/#'+route);
   await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
   await expect(reader).toHaveCount(0);
  }
 });
}
