import {test,expect} from '@playwright/test';

const examples=[
 {url:'/#/organization?q=BA2917C74B&country=IT',title:'Cagliari hospital award to Stago Italia',id:'cagliari-award-title'},
 {url:'/#/products?q=32310252&country=CZ',title:'Brno and Ivančice contract records',id:'cz-procurement-cases'},
 {url:'/#/organization?q=31455056&country=CZ',title:/Kyjov:.*service order/,id:'kyjov-service-order'},
 {url:'/#/products?q=42947652&country=CL',title:'Hospital de Santa Cruz: Stago cuvette award',id:'chile-stago-award'}
] as const;

async function before(page:import('@playwright/test').Page,first:string,second:string){
  return page.evaluate(({first,second})=>{
    const a=document.getElementById(first),b=document.getElementById(second);
    return Boolean(a&&b&&(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING));
  },{first,second});
}
for(const width of [320,1440]){
 test(`exact procurement source results appear before analytics, once, at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  for(const v of examples){
    await page.goto(v.url);
    const records=page.getByRole('region',{name:v.title,exact:true});
    await expect(records).toHaveCount(1);
    await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
    expect(await before(page,v.id,'dashboard-heading')).toBe(true);
  }
 });
}

test('country browsing uses the existing lower supporting section and wrong country hides an exact record',async({page})=>{
  await page.goto('/#/organization?country=CZ');
  const cases=page.getByRole('region',{name:'Brno and Ivančice contract records'});
  await expect(cases).toHaveCount(1);
  expect(await before(page,'dashboard-heading','cz-procurement-cases')).toBe(true);
  await page.goto('/#/organization?q=BA2917C74B&country=FR');
  await expect(page.getByRole('heading',{name:'Evidence monitor',exact:true})).toBeVisible();
  await expect(page.getByRole('region',{name:'Cagliari hospital award to Stago Italia'})).toHaveCount(0);
});
