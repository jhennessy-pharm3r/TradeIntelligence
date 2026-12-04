import {test,expect} from '@playwright/test';

for(const width of [320,1440])test(`offline regional basemap and exact evidence roles at ${width}px`,async({page,context},info)=>{
  const outside:string[]=[];
  await context.route('**/*',request=>{
    if(new URL(request.request().url()).hostname==='127.0.0.1')return request.continue();
    outside.push(request.request().url());return request.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/organization?at-atlas-view=workspace&geo=DE');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const select=atlas.getByLabel('Evidence layer',{exact:true});
  await expect(select).toBeVisible();
  await context.setOffline(true);
  const table=atlas.getByRole('table',{name:'Geography, role and source evidence'});
  const map=atlas.getByRole('region',{name:/· map$/});
  const reference=map.locator('path[class*="atlas-reference-"]');
  const point=map.locator('path[data-atlas-address]');
  const basemap=atlas.getByRole('checkbox',{name:'Regional basemap detail'});
  await expect(basemap).toBeChecked();
  // Do not inherit the app-wide full-size review input geometry for this native checkbox.
  expect((await basemap.boundingBox())?.width).toBeLessThanOrEqual(24);
  await expect(map.locator('svg path')).toHaveCount(177);
  await expect(reference).toHaveCount(0);
  await atlas.getByRole('button',{name:'Fit to cohort',exact:true}).press('Enter');
  await atlas.getByRole('button',{name:'Zoom to see regional detail',exact:true}).press('Enter');
  await expect(map.locator('.atlas-reference-river').first()).toBeVisible();
  await expect(map.locator('.atlas-reference-river').first()).toHaveAttribute('aria-hidden','true');
  await expect(point).toHaveCount(0);
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await basemap.press('Space');
  await expect(page).toHaveURL(/at-atlas-basemap=outline/);
  await expect(reference).toHaveCount(0);
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await page.goBack();
  await expect(basemap).toBeChecked();
  await expect(reference.first()).toBeVisible();
  await page.goForward();
  await expect(basemap).not.toBeChecked();
  await expect(reference).toHaveCount(0);
  await basemap.press('Space');
  await expect(reference.first()).toBeVisible();

  await select.selectOption('mapped-business-address');
  await expect(point).toHaveCount(1);
  await point.press('Enter');
  await expect(point).toBeFocused();
  await expect(page).toHaveURL(/at-atlas-address=fda-facility-3003943960/);
  await atlas.getByRole('button',{name:'Go to selected evidence row',exact:true}).press('Enter');
  const selected=table.getByRole('row',{name:/Lehbrinksweg 59, Lemgo/});
  await expect(selected).toBeFocused();
  const evidence=selected.getByRole('link',{name:/Read atlas evidence for/});
  await evidence.press('Enter');
  await expect(page.getByRole('heading',{name:'Mapped business-address evidence'})).toBeVisible();
  await page.goBack();
  await expect(evidence).toBeFocused();
  await expect(reference.first()).toBeVisible();
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await map.screenshot({path:info.outputPath(`regional-lemgo-${width}.png`)});
  await atlas.screenshot({path:info.outputPath(`atlas-lemgo-${width}.png`)});

  await atlas.getByText('Compare layer eligibility',{exact:true}).press('Enter');
  const guide=atlas.getByRole('table',{name:'What qualifies for each geography role'});
  await expect(guide.locator('tbody tr')).toHaveCount(14);
  await expect(guide.getByRole('button',{name:'National trade context',exact:true})).toHaveCount(0);
  await expect(select.locator('option[value="national-context"]')).toHaveCount(0);
  for(const [role,criterion] of [
    ['Verified manufacturing sites',/site-specific manufacturing activity/],
    ['Verified R&D sites',/site-specific research or development activity/],
    ['Verified logistics sites',/documented|specific logistics role/],
    ['Verified external partners',/dated independent affiliation/],
    ['Observed company imports',/Independent original import line/],
    ['Observed company exports',/Independent original export line/],
    ['Facility hazard evidence',/reproducible spatial join/],
  ] as const){
    await guide.getByRole('button',{name:role,exact:true}).press('Enter');
    await expect(atlas.getByText('Not assessed. No eligible geographic rows to map.',{exact:true})).toBeVisible();
    await expect(atlas.getByRole('paragraph').filter({hasText:'What would qualify:'})).toContainText(criterion);
    await expect(table).toHaveCount(0);
    await expect(point).toHaveCount(0);
    await expect(map.locator('.atlas-map-selectable')).toHaveCount(0);
  }
  await expect(guide.getByRole('button',{name:'Facility hazard evidence',exact:true})).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outside).toEqual([]);
});

test('Canadian regional context does not act like a market row or enter the public copy URL',async({page,context})=>{
  await page.goto('/?discard=OUTER#/trade?geo=CA&q=PRIVATE&at-atlas-layer=market-register&at-atlas-view=workspace');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const table=atlas.getByRole('table',{name:'Geography, role and source evidence'});
  const map=atlas.getByRole('region',{name:/· map$/});
  await expect(atlas.getByText('No matching rows in this reviewed layer. Not evidence of absence.')).toBeVisible();
  await page.goto('/?discard=OUTER#/trade?geo=CA&at-atlas-layer=market-register&at-atlas-view=workspace');
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await context.setOffline(true);
  // Canada is very large: country fit alone can remain at the coarse scale.
  await atlas.getByRole('button',{name:'Fit to cohort',exact:true}).click();
  const detail=atlas.getByRole('button',{name:'Zoom to see regional detail',exact:true});
  await detail.click();
  await expect(map.locator('.atlas-reference-region').first()).toBeVisible();
  await expect(map.locator('[data-atlas-address]')).toHaveCount(0);
  await atlas.getByRole('checkbox',{name:'Regional basemap detail'}).press('Space');
  await atlas.getByText('Public permalink',{exact:true}).press('Enter');
  const permalink=atlas.getByLabel('Public workspace URL');
  await expect(permalink).toHaveValue(/geo=CA&at-atlas-layer=market-register&at-atlas-view=workspace&at-atlas-basemap=outline$/);
  expect(await permalink.inputValue()).not.toMatch(/OUTER|PRIVATE|at-atlas-search/);
  await expect(table.locator('tbody tr')).toHaveCount(1);
});
