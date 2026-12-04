import {expect,test} from '@playwright/test';

test('Organization timeline ordering preserves dated and undated links and refreshes on evidence scope changes',async({page,context})=>{
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/organization');
  const dash=page.getByRole('region',{name:'What is documented about the group?',exact:true});
  const table=dash.getByRole('table',{name:'Corporate records in view'});
  const dateHead=table.getByRole('columnheader',{name:/^Date/});
  const sort=dateHead.getByRole('button');
  const timeline=table.getByRole('rowgroup').last().getByRole('row');
  const metrics=dash.locator('.org-analytics-summary strong');
  const links=()=>timeline.getByRole('link').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
  await expect(metrics).toHaveText(['14','5','1']);
  await expect(timeline).toHaveCount(19);
  const initial=await links();
  const newest=[...initial.slice(0,14).reverse(),...initial.slice(14)];
  expect(newest).not.toEqual(initial);
  await context.setOffline(true);

  for(const desc of [true,false,true]){
    await sort.press('Space');
    await expect(dateHead).toHaveAttribute('aria-sort',desc?'descending':'ascending');
    await expect(sort).toBeFocused();
    expect(await links()).toEqual(desc?newest:initial);
    await expect(metrics).toHaveText(['14','5','1']);
  }

  const search=page.getByRole('search').getByLabel('Search published evidence');
  await search.fill('Tcoag');
  await search.press('Enter');
  await expect(page).toHaveURL('/#/organization?q=Tcoag');
  await expect(metrics).toHaveText(['1','1','0']);
  await expect(timeline).toHaveCount(2);
  await expect(dateHead).toHaveAttribute('aria-sort','descending');
  const scoped=await links();
  expect(scoped).toHaveLength(2);
  for(const href of scoped){
    expect(href).toMatch(/^#\/organization\?q=Tcoag&record=.+$/);
    expect(newest).toContain(href?.replace('?q=Tcoag&record=','?record='));
  }

  await page.goBack();
  await expect(page).toHaveURL('/#/organization');
  await expect(metrics).toHaveText(['14','5','1']);
  await expect(timeline).toHaveCount(19);
  await expect(dateHead).toHaveAttribute('aria-sort','descending');
  expect(await links()).toEqual(newest);
});
