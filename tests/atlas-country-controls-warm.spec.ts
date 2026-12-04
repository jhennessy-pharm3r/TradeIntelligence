import {expect,test} from '@playwright/test';

test('Atlas country controls retain exact rows through table toggles and refresh on committed search and Back',async({page,context})=>{
  await page.setViewportSize({width:320,height:900});
  const outside:string[]=[];
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1')return route.continue();
    outside.push(url.origin);
    return route.abort();
  });
  await page.goto('/#/organization?at-atlas-view=workspace');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const table=atlas.getByRole('table',{name:'Geography, role and source evidence'});
  const country=atlas.getByRole('group',{name:'Atlas country selection'});
  const result=atlas.locator('.atlas-results');
  const buttons=()=>country.getByRole('button').allTextContents();
  await expect(result).toContainText('7 filed address rows · 2 unassigned candidate FEIs');
  await expect(table.locator('tbody tr')).toHaveCount(9);
  const available=await buttons();
  expect(available).toContain('Germany');
  await context.setOffline(true);

  for(let i=0;i<2;i++){
    const hide=atlas.getByRole('button',{name:'Hide evidence table'});
    await hide.press('Enter');
    const show=atlas.getByRole('button',{name:'Show evidence table'});
    await expect(show).toBeFocused();
    await expect(table).toHaveCount(0);
    await show.press('Enter');
    await expect(hide).toBeFocused();
    await expect(table.locator('tbody tr')).toHaveCount(9);
    expect(await buttons()).toEqual(available);
  }

  const search=atlas.getByRole('searchbox',{name:'Search atlas evidence'});
  await search.fill('Germany');
  expect(await buttons()).toEqual(available);
  await search.press('Enter');
  await expect(table.locator('tbody tr')).toHaveCount(1);
  expect(await buttons()).toEqual(['All countries','Germany']);
  const germany=country.getByRole('button',{name:'Germany',exact:true});
  await germany.press('Enter');
  await expect(germany).toHaveAttribute('aria-pressed','true');
  await expect(page).toHaveURL(/geo=DE/);
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await page.goBack();
  await expect(germany).toHaveAttribute('aria-pressed','false');
  await expect(search).toHaveValue('Germany');
  await page.goBack();
  await expect(table.locator('tbody tr')).toHaveCount(9);
  expect(await buttons()).toEqual(available);
  await atlas.getByRole('combobox',{name:'Evidence layer'}).selectOption('operating-site');
  await expect(result).toHaveText('Not assessed. No eligible geographic rows to map.');
  expect(await buttons()).toEqual(['All countries']);
  await page.goBack();
  await expect(table.locator('tbody tr')).toHaveCount(9);
  expect(await buttons()).toEqual(available);
  expect(outside).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
