import {test,expect} from '@playwright/test';

for(const width of [320,1440]) test(`public business-address only: atlas workspace at ${width}px`,async({page,context},info)=>{
  const external:string[]=[];
  await context.route('**/*',r=>{
    if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
    external.push(r.request().url());return r.abort();
  });
  await page.setViewportSize({width,height:906});
  await page.goto('/#/overview');
  const entry=page.getByRole('link',{name:'Open geographic workspace',exact:true});
  await expect(entry).toBeVisible();
  await context.setOffline(true);
  await entry.press('Enter');
  const title=page.getByRole('heading',{name:'Geographic workspace',exact:true});
  await expect(title).toBeFocused();
  await expect(page).toHaveURL(/at-atlas-view=workspace/);
  await expect(page.getByRole('region',{name:'Executive questions',exact:true})).toHaveCount(0);

  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const map=atlas.getByRole('region',{name:/· map$/});
  const table=atlas.getByRole('table',{name:'Geography, role and source evidence'});
  const layer=atlas.getByLabel('Evidence layer',{exact:true});
  const point=map.locator('path[data-atlas-address="fda-facility-3003943960"]');
  await expect(map.locator('path')).toHaveCount(177);
  await expect(map.locator('.atlas-context-country').first()).toBeVisible();
  expect(await map.locator('.atlas-context-label').count()).toBeLessThanOrEqual(34);
  await expect(point).toHaveCount(0);
  await map.scrollIntoViewIfNeeded();
  await map.focus();
  const initialZoom=await map.getAttribute('data-atlas-zoom');
  const box=(await map.boundingBox())!;
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.wheel(0,-320);
  await expect(map).not.toHaveAttribute('data-atlas-zoom',initialZoom!);
  await atlas.getByRole('button',{name:'Reset map',exact:true}).press('Enter');

  await layer.selectOption('mapped-business-address');
  await expect(table.locator('tbody tr')).toHaveCount(3);
  await expect(map.locator('path[data-atlas-address]')).toHaveCount(3);
  await expect(point).toHaveCount(1);
  await expect(table).toContainText('not an operating site');
  await expect(atlas.getByText(/measured positional accuracy is unknown./)).toBeVisible();
  await atlas.getByRole('group',{name:'Atlas country selection'}).getByRole('button',{name:'Germany',exact:true}).press('Enter');
  await expect(page).toHaveURL(/geo=DE/);
  const search=atlas.getByLabel('Search atlas evidence');
  await search.fill('3003943960');
  await search.press('Enter');
  await expect(page).toHaveURL(/at-atlas-search=3003943960/);
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await point.press('Enter');
  await expect(page).toHaveURL(/at-atlas-address=fda-facility-3003943960/);
  await expect(point).toBeFocused();
  await atlas.getByRole('button',{name:'Clear address selection',exact:true}).press('Enter');
  await expect(page).not.toHaveURL(/at-atlas-address=/);
  await table.getByRole('button',{name:'Locate mapped business address',exact:true}).press('Enter');
  await expect(page).toHaveURL(/at-atlas-address=fda-facility-3003943960/);
  await expect(map).toHaveAttribute('data-atlas-center','52,9');
  await expect(map.locator('.atlas-context-place').first()).toBeVisible();
  await atlas.getByRole('button',{name:'Hide evidence table',exact:true}).press('Enter');
  await expect(table).toBeHidden();
  await point.click();
  await expect(table).toBeVisible();
  await atlas.screenshot({path:info.outputPath(`public-business-address-${width}.png`)});

  const evidence=table.getByRole('link',{name:'Read atlas evidence for fda-facility-3003943960',exact:true});
  await expect(evidence).toHaveAttribute('href',/country=US&record=fda-facility-3003943960/);
  await evidence.press('Enter');
  await expect(page.getByRole('heading',{name:'Mapped business-address evidence',exact:true})).toBeVisible();
  await expect(atlas).toHaveCount(0);
  await page.goBack();
  await expect(evidence).toBeFocused();
  await expect(search).toHaveValue('3003943960');
  await expect(layer).toHaveValue('mapped-business-address');
  await expect(point).toHaveCount(1);

  await layer.selectOption('operating-site');
  await expect(point).toHaveCount(0);
  await expect(atlas.getByText('Not assessed. No eligible geographic rows to map.')).toBeVisible();
  await layer.selectOption('external-partner');
  await expect(point).toHaveCount(0);
  await layer.selectOption('hazard');
  await expect(point).toHaveCount(0);
  await atlas.getByRole('link',{name:'Return to dashboard',exact:true}).press('Enter');
  await expect(entry).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(external).toEqual([]);
});

test('direct workspace from Organization and Trade keeps legacy and geographic scopes independent',async({page})=>{
  await page.goto('/#/organization?country=DE&geo=DE&at-atlas-layer=mapped-business-address&at-atlas-view=workspace');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  await expect(atlas.getByText('This layer does not apply to the current evidence filters.')).toBeVisible();
  await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(0);
  await page.getByLabel('Evidence jurisdiction').selectOption('US');
  await expect(page).toHaveURL(/country=US&geo=DE/);
  await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(1);
  await atlas.getByRole('link',{name:'Read atlas evidence for fda-facility-3003943960'}).press('Enter');
  await page.getByRole('link',{name:'Close facility detail',exact:true}).press('Enter');
  await expect(page).toHaveURL(/at-atlas-view=workspace/);
  await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(1);
  await page.goto('/#/trade');
  await page.getByRole('link',{name:'Open geographic workspace',exact:true}).press('Enter');
  await expect(atlas.getByLabel('Evidence layer',{exact:true})).toHaveValue('refusal-jurisdiction');
  await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(0);
  await expect(atlas.getByRole('table',{name:'Geography, role and source evidence'}).locator('tbody tr')).toHaveCount(2);
});


test('explicit public permalink excludes analyst search, outer query, and unsupported row IDs without sending',async({page,context})=>{
  const outside:string[]=[];
  await context.route('**/*',r=>{
    if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
    outside.push(r.request().url());return r.abort();
  });
  await page.goto('/?outerDummy=OUTER-DUMMY#/organization?q=GLOBAL-DUMMY&country=US&geo=DE&at-atlas-view=workspace&at-atlas-layer=mapped-business-address&at-atlas-search=ATLAS-DUMMY&at-register-search=TABLE-DUMMY&at-atlas-address=unapproved-id');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const details=atlas.getByText('Public permalink',{exact:true});
  await expect(details).toBeVisible();
  await context.setOffline(true);
  const original=page.url();
  await details.press('Enter');
  const value=atlas.getByLabel('Public workspace URL');
  const scrubbed=new URL('/#/organization?geo=DE&at-atlas-layer=mapped-business-address&at-atlas-view=workspace',original).href;
  await expect(value).toHaveValue(scrubbed);
  await expect(atlas.getByText(/Copying your current browser address includes any submitted searches/)).toBeVisible();
  await atlas.getByRole('button',{name:'Select permalink',exact:true}).press('Enter');
  await expect(value).toBeFocused();
  expect(await value.evaluate(input=>({text:input.value,start:input.selectionStart,end:input.selectionEnd})))
    .toEqual({text:scrubbed,start:0,end:scrubbed.length});
  expect(page.url()).toBe(original);
  await page.evaluate(()=>location.hash='#/organization?q=Lemgo&country=US&geo=DE&at-atlas-view=workspace&at-atlas-layer=mapped-business-address&at-atlas-search=3003943960&at-atlas-address=fda-facility-3003943960');
  await expect(value).toHaveValue(scrubbed+'&at-atlas-address=fda-facility-3003943960');
  await page.goBack();
  await expect(page).toHaveURL(original);
  await expect(value).toHaveValue(scrubbed);
  expect(outside).toEqual([]);
});
