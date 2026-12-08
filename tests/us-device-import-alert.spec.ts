import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`FDA alert is bounded to U.S. source context at ${width}px`,async({page,context,baseURL})=>{
  const origin=new URL(baseURL!).origin;
  const outside:string[]=[];
  await context.route('**/*',request=>{
    if(new URL(request.request().url()).origin===origin)return request.continue();
    outside.push(request.request().url());return request.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/regulation?country=AR&geo=FR');
  const overview=page.getByRole('region',{name:'Regulatory exposure overview',exact:true});
  const card=overview.getByTestId('us-device-import-alert');
  await expect(card).toHaveCount(0);
  await overview.getByRole('button',{name:'Source updates',exact:true}).press('Enter');
  await expect(overview.getByRole('heading',{name:'Latest recorded source reviews',exact:true})).toBeFocused();
  await card.locator('summary').press('Enter');
  await expect(card.getByText(/No exact name matched.*13 distinct filed names.*6 firm headings/)).toBeVisible();
  await expect(card.getByText(/704\(a\)\(4\)/)).toBeVisible();
  await expect(card.getByRole('link',{name:/Open FDA import alert/})).toHaveAttribute('href','https://www.accessdata.fda.gov/cms_Ia/importalert_601.html');
  const jurisdiction=overview.getByLabel('Source jurisdiction',{exact:true});
  await jurisdiction.selectOption('CA');
  await expect(card).toHaveCount(0);
  await jurisdiction.selectOption('US');
  await expect(card).toHaveCount(1);
  await expect(page).toHaveURL(/country=AR.*geo=FR/);
  expect(outside).toEqual([]);
});
