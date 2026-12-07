import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`Overview Atlas is a compact, sourced preview and opens the full register at ${width}px`,async({page,context},info)=>{
  await page.setViewportSize({width,height:900});
  const outside:string[]=[];
  await context.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    outside.push(route.request().url());
    return route.abort();
  });
  await page.goto('/#/overview');
  const graph=page.getByRole('region',{name:'Global relationship network',exact:true});
  const card=page.getByRole('region',{name:'Global evidence map',exact:true});
  const map=card.getByRole('region',{name:'FDA filed addresses · map',exact:true});
  const priority=page.getByRole('region',{name:'Priority investigations',exact:true});
  const entry=card.getByRole('link',{name:'Open geographic workspace',exact:true});
  await expect(map.locator('svg path')).toHaveCount(177);
  await expect(map.locator('.atlas-context-label').first()).toBeVisible();
  await expect(map.locator('[data-atlas-country="DE"]')).toHaveClass(/atlas-map-selectable/);
  await expect(card.getByText('7 filed address rows · 2 unassigned FEIs')).toBeVisible();
  await expect(card.getByRole('table')).toHaveCount(0);
  await expect(card.getByLabel('Search atlas evidence')).toHaveCount(0);
  await expect(card.getByLabel('Evidence layer',{exact:true})).toHaveCount(0);
  await expect(page.getByRole('region',{name:'Executive decision KPIs'}).getByRole('link')).toHaveCount(6);
  const graphBox=(await graph.boundingBox())!,cardBox=(await card.boundingBox())!,mapBox=(await map.boundingBox())!,priorityBox=(await priority.boundingBox())!;
  if(width===320){
    expect(cardBox.y).toBeGreaterThan(graphBox.y);
    expect(cardBox.height).toBeLessThanOrEqual(441);
    expect(priorityBox.y).toBeLessThan(2050);
  }else{
    expect(Math.abs(cardBox.y-graphBox.y)).toBeLessThan(3);
    expect(cardBox.x).toBeGreaterThanOrEqual(graphBox.x+graphBox.width);
    expect(900-mapBox.y).toBeGreaterThanOrEqual(100);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  console.log(`Overview ${width}px document geometry`,JSON.stringify({graphTop:graphBox.y,cardTop:cardBox.y,cardHeight:cardBox.height,mapTop:mapBox.y,priorityTop:priorityBox.y}));
  await page.screenshot({path:info.outputPath(`overview-compact-${width}.png`),fullPage:true});
  await card.screenshot({path:info.outputPath(`overview-map-${width}.png`)});
  await entry.press('Enter');
  const title=page.getByRole('heading',{name:'Global atlas',exact:true});
  await expect(title).toBeFocused();
  await expect(page).toHaveURL(/#\/overview\?at-atlas-view=workspace$/);
  const table=page.getByRole('table',{name:'Geography, role and source evidence'});
  await expect(table.locator('tbody tr')).toHaveCount(9);
  await expect(card).toHaveCount(0);
  await page.goBack();
  await expect(entry).toBeFocused();
  await expect(card.getByRole('table')).toHaveCount(0);
  expect(outside).toEqual([]);
});

test('compact preview retains the exact mapped address and deep-link filters',async({page})=>{
  await page.goto('/#/overview?country=US&geo=DE&at-atlas-layer=mapped-business-address&at-atlas-search=3003943960');
  const card=page.getByRole('region',{name:'Global evidence map',exact:true});
  const marker=card.locator('[data-atlas-address="fda-facility-3003943960"]');
  await expect(card.locator('[data-atlas-address]')).toHaveCount(1);
  await expect(card.getByText('1 mapped business address')).toBeVisible();
  await expect(card.getByText('Address point',{exact:true})).toBeVisible();
  await marker.press('Enter');
  const search=new URLSearchParams(new URL(page.url()).hash.split('?',2)[1]);
  for(const [name,value] of Object.entries({country:'US',geo:'DE','at-atlas-layer':'mapped-business-address','at-atlas-search':'3003943960','at-atlas-view':'workspace','at-atlas-address':'fda-facility-3003943960'}))
    expect(search.get(name)).toBe(value);
  await expect(page.getByRole('table',{name:'Geography, role and source evidence'}).locator('tbody tr')).toHaveCount(1);
  await page.goBack();
  await expect(card.getByRole('link',{name:'Open geographic workspace'})).toBeFocused();
  await expect(marker).toBeVisible();
});

test('unsupported layers and empty geography are not promoted to evidence',async({page})=>{
  await page.goto('/#/overview?at-atlas-layer=operating-site');
  const card=page.getByRole('region',{name:'Global evidence map',exact:true});
  await expect(card.getByText('Not assessed. No eligible rows to map.')).toBeVisible();
  await expect(card.locator('.atlas-map-selectable')).toHaveCount(0);
  await page.goto('/#/overview?geo=CA&at-atlas-search=NO-EXACT-ADDR-EXISTS');
  await expect(card.getByText('No matching rows in this layer; not evidence of absence.')).toBeVisible();
  await expect(card.locator('.atlas-map-selectable')).toHaveCount(0);
});
