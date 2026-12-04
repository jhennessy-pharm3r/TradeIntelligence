import {test,expect} from '@playwright/test';

for(const width of [320,1440])test(`offline atlas map, table and drill-back at ${width}px`,async({page,context},testInfo)=>{
  await page.setViewportSize({width,height:900});
  const outside:string[]=[];
  await context.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    outside.push(route.request().url());return route.abort();
  });
  await page.goto('/#/overview');
  const entry=page.getByRole('region',{name:'Global evidence map',exact:true}).getByRole('link',{name:'Open geographic workspace',exact:true});
  await entry.press('Enter');
  await expect(page.getByRole('heading',{name:'Global atlas',exact:true})).toBeFocused();
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const map=atlas.getByRole('region',{name:'FDA filed addresses · map',exact:true});
  const table=atlas.getByRole('table',{name:'Geography, role and source evidence'});
  const countries=atlas.getByRole('group',{name:'Atlas country selection'});
  await expect(map.locator('svg path')).toHaveCount(177);
  await expect(table.locator('tbody tr')).toHaveCount(9);
  await expect(atlas.getByRole('status')).toContainText('7 filed address rows · 2 unassigned candidate FEIs');
  await context.setOffline(true);
  const startZoom=await map.getAttribute('data-atlas-zoom');
  await atlas.getByRole('button',{name:'Zoom in',exact:true}).press('Enter');
  await expect(map).not.toHaveAttribute('data-atlas-zoom',startZoom!);
  await map.press('-');
  await expect(map).toHaveAttribute('data-atlas-zoom',startZoom!);
  await map.press('+');
  await expect(map).not.toHaveAttribute('data-atlas-zoom',startZoom!);
  const centre=await map.getAttribute('data-atlas-center');
  await map.press('ArrowRight');
  await expect(map).not.toHaveAttribute('data-atlas-center',centre!);
  await map.scrollIntoViewIfNeeded();
  const box=await map.boundingBox();
  if(!box)throw Error('Map viewport is not rendered');
  const beforeDrag=await map.getAttribute('data-atlas-center');
  await page.mouse.move(box.x+box.width*0.42,box.y+box.height*0.29);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*0.65,box.y+box.height*0.29,{steps:5});
  await page.mouse.up();
  await expect(map).not.toHaveAttribute('data-atlas-center',beforeDrag!);
  await atlas.getByRole('button',{name:'Reset map',exact:true}).press('Enter');
  await expect(map).toHaveAttribute('data-atlas-zoom',startZoom!);

  await countries.getByRole('button',{name:'Germany',exact:true}).press('Enter');
  await expect(page).toHaveURL(/geo=DE/);
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await atlas.getByRole('button',{name:'Fit to cohort',exact:true}).press('Enter');
  await expect(map).not.toHaveAttribute('data-atlas-zoom',startZoom!);
  // The dedicated map no longer expands an inline dashboard. Its equivalent
  // viewport change is hiding/showing the register without losing the cohort.
  await atlas.getByRole('button',{name:'Hide evidence table',exact:true}).press('Enter');
  await expect(table).toBeHidden();
  await expect(map).toBeVisible();
  const show=atlas.getByRole('button',{name:'Show evidence table',exact:true});
  await expect(show).toBeFocused();
  await show.press('Enter');
  await expect(table.locator('tbody tr')).toHaveCount(1);
  const link=table.getByRole('row',{name:/tcoag|lemgo/i}).getByRole('link',{name:/Read atlas evidence/});
  await expect(link).toHaveAttribute('href',/country=US&record=fda-facility-3003943960&geo=DE&at-atlas-layer=filed-address&at-atlas-view=workspace$/);
  await expect(link).toHaveAccessibleDescription(/tcoag|lemgo/i);
  await atlas.screenshot({path:testInfo.outputPath('atlas-germany.png')});
  await link.press('Enter');
  await expect(page).toHaveURL(/record=fda-facility-3003943960/);
  await expect(atlas).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/geo=DE/);
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await expect(link).toBeFocused();
  // Use an actual SVG polygon pointer, not the accessible equivalent above.
  await atlas.getByRole('button',{name:'Fit to cohort',exact:true}).click();
  await map.locator('path[data-atlas-country="DE"]').click();
  await expect(page).not.toHaveURL(/geo=DE/);
  await expect(table.locator('tbody tr')).toHaveCount(9);

  const layer=atlas.getByLabel('Evidence layer',{exact:true});
  await layer.selectOption('market-register');
  await expect(table.locator('tbody tr')).toHaveCount(4);
  await expect(table).toContainText('12 of 12 reviewed licence–device records');
  const atlasSearch=atlas.getByLabel('Search atlas evidence');
  await atlasSearch.fill('Taiwan');
  await expect(table.locator('tbody tr')).toHaveCount(4);
  await atlasSearch.press('Enter');
  await expect(atlasSearch).toBeFocused();
  await expect(page).toHaveURL(/at-atlas-search=Taiwan/);
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await expect(table).toContainText('6 of 6 reviewed licence IDs');
  await atlas.getByRole('button',{name:'Clear atlas search'}).click();
  await expect(atlasSearch).toBeFocused();
  await layer.selectOption('company-trade');
  await expect(atlas.getByRole('status')).toContainText('Not assessed');
  await expect(table).toHaveCount(0);
  for(const option of ['operating-site','hazard','upstream-reported']){
    await layer.selectOption(option);
    await expect(atlas.getByRole('status')).toContainText('Not assessed');
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outside).toEqual([]);
});


test('submitted atlas-only search and nondefault layer are native-history and reload owned',async({page,context})=>{
  await page.goto('/#/overview');
  const entry=page.getByRole('region',{name:'Global evidence map',exact:true}).getByRole('link',{name:'Open geographic workspace',exact:true});
  await entry.press('Enter');
  await expect(page.getByRole('heading',{name:'Global atlas',exact:true})).toBeFocused();
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const layers=atlas.getByLabel('Evidence layer',{exact:true});
  const search=atlas.getByLabel('Search atlas evidence');
  await expect(layers).toBeVisible();
  await context.setOffline(true);
  await layers.selectOption('refusal-jurisdiction');
  await expect(page).toHaveURL(/at-atlas-layer=refusal-jurisdiction/);
  await search.fill('Tcoag');
  await search.press('Enter');
  await expect(page).toHaveURL(/at-atlas-search=Tcoag/);
  const rows=atlas.getByRole('table',{name:'Geography, role and source evidence'});
  await expect(rows.locator('tbody tr')).toHaveCount(1);
  const detail=rows.getByRole('row',{name:/Tcoag Ireland Limited/}).getByRole('link',{name:/Read atlas evidence/});
  await expect(detail).toHaveAttribute('href',/record=fda-refusal-line-ca5a98fe036e92e7ea23&at-atlas-layer=refusal-jurisdiction&at-atlas-search=Tcoag/);
  await detail.press('Enter');
  await expect(atlas).toHaveCount(0);
  await page.goBack();
  await expect(layers).toHaveValue('refusal-jurisdiction');
  await expect(search).toHaveValue('Tcoag');
  await expect(detail).toBeFocused();
  await page.goForward();
  await expect(atlas).toHaveCount(0);
  await page.goBack();
  await expect(detail).toBeFocused();
  await context.setOffline(false);
  await page.reload();
  await expect(layers).toHaveValue('refusal-jurisdiction');
  await expect(search).toHaveValue('Tcoag');
  await expect(rows.locator('tbody tr')).toHaveCount(1);
  await atlas.getByRole('button',{name:'Clear atlas search'}).click();
  await expect(search).toBeFocused();
  await expect(page).not.toHaveURL(/at-atlas-search=/);
  await expect(rows.locator('tbody tr')).toHaveCount(2);
});
