import {test,expect} from '@playwright/test';

for(const width of [320,1440])test(`offline atlas map, table and drill-back at ${width}px`,async({page,context},testInfo)=>{
  await page.setViewportSize({width,height:900});
  const outside:string[]=[];
  await context.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    outside.push(route.request().url());return route.abort();
  });
  await page.goto('/#/overview');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const map=atlas.getByRole('region',{name:'FDA filed addresses · map',exact:true});
  const table=atlas.getByRole('table',{name:'Geography, role and source evidence'});
  const countries=atlas.getByRole('group',{name:'Atlas country selection'});
  await expect(map.locator('svg path')).toHaveCount(177);
  await expect(table.locator('tbody tr')).toHaveCount(9);
  await context.setOffline(true);
  const startZoom=await map.getAttribute('data-atlas-zoom');
  await atlas.getByRole('button',{name:'Zoom in',exact:true}).press('Enter');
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
  await atlas.getByRole('button',{name:'Expand map',exact:true}).press('Enter');
  await expect(atlas.getByRole('button',{name:'Compact view',exact:true})).toBeVisible();
  await atlas.getByRole('button',{name:'Compact view',exact:true}).press('Enter');
  const link=table.getByRole('link',{name:/tcoag|lemgo/i});
  await expect(link).toHaveAttribute('href',/country=US&record=fda-facility-3003943960/);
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
  await atlas.getByLabel('Search atlas evidence').fill('Taiwan');
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await expect(table).toContainText('6 of 6 reviewed licence IDs');
  await atlas.getByRole('button',{name:'Clear atlas search'}).click();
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
