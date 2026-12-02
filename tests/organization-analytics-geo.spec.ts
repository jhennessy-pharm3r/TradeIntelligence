import {expect,test} from '@playwright/test';

test('Organization evidence follows its own jurisdiction and retains separate atlas context through native Back',async({page,context})=>{
  const calls:string[]=[];
  await context.route('**/*',request=>{
    const u=new URL(request.request().url());calls.push(u.href);
    return u.hostname==='127.0.0.1'?request.continue():request.abort();
  });
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/organization?country=VN&geo=CH');
  const dash=page.getByRole('region',{name:'What is documented about the group?',exact:true});
  const roles=dash.getByRole('region',{name:'Documented group roles'});
  const jurisdiction=page.getByRole('search').getByLabel('Evidence jurisdiction');
  const target=roles.getByRole('link',{name:'Lemgo instruments and consumables site'});
  await expect(jurisdiction).toHaveValue('VN');
  await expect(roles.getByRole('listitem')).toHaveCount(2);
  await expect(dash.locator('.org-analytics-summary strong')).toHaveText(['0','0','0']);
  await expect(target).toHaveAttribute('href','#/organization?country=DE&record=stago-lemgo-site&geo=CH');
  const loaded=[...calls];
  await context.setOffline(true);
  await target.press('Enter');
  await expect(page).toHaveURL('/#/organization?country=DE&record=stago-lemgo-site&geo=CH');
  await expect(page.getByRole('heading',{name:'Lemgo instruments and consumables site',exact:true})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('/#/organization?country=VN&geo=CH');
  await expect(jurisdiction).toHaveValue('VN');
  await expect(target).toBeFocused();
  await expect(roles.getByRole('listitem')).toHaveCount(2);
  expect(calls).toEqual(loaded);
});
