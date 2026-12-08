import {test,expect} from '@playwright/test';

const cases=[
  ['32393704','STA-R MAX Cap Piercing: repair order','102,765.88'],
  ['32657176','STA-R Max 3 CP: repair order','122,795.09'],
  ['33705648','STA-R Max 3 CP: service order','68,804.00']
] as const;
for(const width of [320,1440]){
 test(`Bulovka exact filing searches show one source record at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  for(const [record,title,amount] of cases){
    await page.goto('/#/organization?q='+record+'&country=CZ');
    const section=page.getByRole('region',{name:'Bulovka analyzer repair and service orders'});
    await expect(section.getByRole('article')).toHaveCount(1);
    await expect(section.getByRole('heading',{name:title,exact:true})).toBeVisible();
    await expect(section.getByText('CZK '+amount+' excluding VAT',{exact:true})).toBeVisible();
    await expect(section.getByRole('link',{name:'Register filing '+record+' (new tab)'})).toHaveAttribute('href','https://smlouvy.gov.cz/smlouva/'+record);
    await expect(section).not.toContainText('DB59013423');
    expect(await page.locator('#bulovka-service-orders').evaluate(el=>Boolean(el.compareDocumentPosition(document.getElementById('dashboard-heading')!)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  }
 });
}

test('Bulovka keeps Max 3 orders separate and does not leak into another country or model',async({page})=>{
  const section=page.getByRole('region',{name:'Bulovka analyzer repair and service orders'});
  await page.goto('/#/products?q=STA-R%20Max%203%20CP&country=CZ');
  await expect(section.getByRole('article')).toHaveCount(2);
  await expect(section.getByText('These are separate orders',{exact:false})).toBeVisible();
  await page.goto('/#/products?q=32657176&country=IT');
  await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
  await expect(section).toHaveCount(0);
  await page.goto('/#/products?q=STA%20Compact%20Max&country=CZ');
  await expect(page.getByRole('region',{name:'Brno and Ivančice contract records'})).toBeVisible();
  await expect(section).toHaveCount(0);
});
