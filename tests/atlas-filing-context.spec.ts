import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('Trade Atlas separates reported origin from U.S. filing jurisdiction offline at '+width+'px',async({page,context,baseURL},info)=>{
  const origin=new URL(baseURL!).origin,outside:string[]=[],errors:string[]=[];
  await context.route('**/*',r=>{
    if(new URL(r.request().url()).origin===origin)return r.continue();
    outside.push(r.request().url());return r.abort();
  });
  page.on('pageerror',error=>errors.push(error.name));
  await page.setViewportSize({width,height:900});
  await page.goto('/#/trade?country=US&at-atlas-view=workspace');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const layer=atlas.getByLabel('Evidence layer',{exact:true});
  const toggle=atlas.getByRole('button',{name:'Review reported origin',exact:true});
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await expect(atlas.locator('.atlas-map-selectable')).toHaveCount(1);
  await context.setOffline(true);
  await toggle.press('Enter');
  await expect(page).toHaveURL(/at-atlas-filing-context=reported-origin$/);
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  const map=atlas.getByRole('region',{name:'Reported origin → U.S. FDA filing jurisdiction · map',exact:true});
  await expect(map).toBeVisible();
  const summary=atlas.getByText('No eligible reported origins to draw.',{exact:false});
  await expect(summary).toBeVisible();
  expect((await summary.boundingBox())!.y).toBeLessThan((await map.boundingBox())!.y);
  await expect(map.locator('.atlas-map-selectable, path[data-atlas-address], polyline')).toHaveCount(0);
  await expect(atlas).toContainText('This is reported filing context, not a route or shipment.');
  await expect(atlas).toContainText('A reported manufacturer address is not origin.');
  const table=atlas.getByRole('table',{name:'Exact FDA filing evidence (origin not established)',exact:true});
  await expect(table.locator('tbody tr')).toHaveCount(2);
  await expect(table.getByText('Reported origin: not established',{exact:true})).toHaveCount(2);
  await expect(table.getByRole('button',{name:'United States',exact:true})).toHaveCount(2);
  await atlas.getByRole('button',{name:'Hide evidence table',exact:true}).press('Enter');
  await expect(table).toBeHidden();
  await expect(atlas).toContainText('Basemap only: no eligible origin connections');
  await atlas.getByRole('button',{name:'Show evidence table',exact:true}).press('Enter');
  const search=atlas.getByRole('searchbox',{name:'Search atlas evidence',exact:true});
  await search.fill('Tcoag');
  await search.press('Enter');
  await expect(table.locator('tbody tr')).toHaveCount(1);
  const detail=table.getByRole('link',{name:'Read atlas evidence for fda-refusal-line-ca5a98fe036e92e7ea23',exact:true});
  await expect(detail).toHaveAttribute('href',/country=US&record=fda-refusal-line-ca5a98fe036e92e7ea23&at-atlas-layer=refusal-jurisdiction&at-atlas-filing-context=reported-origin/);
  await detail.press('Enter');
  await expect(page).toHaveURL(/record=fda-refusal-line-ca5a98fe036e92e7ea23/);
  await expect(atlas).toHaveCount(0);
  await page.goBack();
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await expect(search).toHaveValue('Tcoag');
  await expect(detail).toBeFocused();
  await page.goForward();
  await expect(page).toHaveURL(/record=fda-refusal-line-ca5a98fe036e92e7ea23/);
  await page.goBack();
  await expect(detail).toBeFocused();
  await atlas.getByText('Public permalink',{exact:true}).press('Enter');
  const publicLink=atlas.getByRole('textbox',{name:'Public workspace URL',exact:true});
  await expect(publicLink).not.toHaveValue(/filing-context|at-atlas-search|record=/);
  await atlas.screenshot({path:info.outputPath('filing-context-'+width+'.png')});
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await expect(atlas.locator('.atlas-map-selectable')).toHaveCount(1);
  await layer.selectOption('company-trade');
  await expect(toggle).toHaveCount(0);
  await expect(atlas).not.toContainText('Reported origin → U.S. FDA filing jurisdiction');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  for(const bad of [
    '#/trade?country=US&at-atlas-view=workspace&at-atlas-layer=refusal-jurisdiction&at-atlas-layer=company-trade',
    '#/trade?country=US&at-atlas-view=workspace&at-atlas-layer=refusal-jurisdiction&at-atlas-layer=refusal-jurisdiction',
    '#/trade?country=US&at-atlas-view=workspace?q=blocked&at-stago-history-origin=IE',
    '#/trade?country=US&country=IE&at-atlas-view=workspace',
  ]){
    await page.evaluate(hash=>{location.hash=hash;},bad);
    await expect(page).toHaveURL(baseURL!+bad);
    await expect(atlas).toBeVisible();
    await expect(toggle).toHaveCount(0);
    await expect(atlas.getByText('No eligible reported origins to draw.',{exact:false})).toHaveCount(0);
  }
  expect(outside).toEqual([]);expect(errors).toEqual([]);
});
