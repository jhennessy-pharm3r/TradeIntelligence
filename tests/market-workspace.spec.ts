import {test,expect,type Locator} from '@playwright/test';
import {readFileSync} from 'node:fs';
test('global market full cohort, cross-filter, exact manufacturer drill-through and export',async({page},info)=>{
 await page.addInitScript(()=>localStorage.setItem('pharm3r-atlas-mode','offline'));
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/#/market');
 await expect(page.locator('.frame.market-active .rail')).toHaveCSS('background-color','rgb(36, 67, 73)');
 const metrics=page.locator('.market-kpis');
 await expect(metrics).toContainText('291,602');
 await expect(metrics).toContainText('19,029');
 await expect(metrics).toContainText('13,957');
 await expect(page.getByText('135 of 137 reported origins have approximate Natural Earth boundaries.',{exact:false})).toBeVisible();
 await expect(page.getByText('Unmapped source codes:',{exact:false})).toContainText('GP');
 await expect(page.getByText('Unmapped source codes:',{exact:false})).toContainText('WE');
 await page.screenshot({path:info.outputPath('market-overview-desktop.png'),fullPage:false});
 await page.getByRole('combobox',{name:'Reported origin',exact:true}).selectOption('IN');
 await expect(metrics).toContainText('57,765');
 await page.getByRole('navigation',{name:'Market workspaces'}).getByRole('link',{name:'Manufacturers'}).click();
 await expect(page).toHaveURL(/origin=IN/);
 await page.locator('.market-table-scroll tbody a').first().click();
 await expect(page).toHaveURL(/fei=\d+/);
 await page.screenshot({path:info.outputPath('market-manufacturer-profile.png'),fullPage:false});
 await expect(page.locator('.market-chips')).toContainText('FEI');
 const dl=page.waitForEvent('download');await page.getByRole('button',{name:'Export cohort CSV'}).click();expect((await dl).suggestedFilename()).toBe('pharm3r-fda-market-intersections.csv');
 await page.reload();await expect(page.locator('.market-chips')).toContainText('FEI');
 await page.getByRole('button',{name:'Reset filters'}).click();await expect(metrics).toContainText('291,602');
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('navigation',{name:'Market workspaces'}).getByRole('link',{name:'Overview'}).click();
 await expect(metrics).toContainText('291,602');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
 await page.screenshot({path:info.outputPath('market-overview-mobile.png'),fullPage:false});
 await page.getByRole('navigation',{name:'Market workspaces'}).getByRole('link',{name:'Source coverage'}).click();
 await expect(page.getByText('Unfiltered archive context',{exact:false})).toBeVisible();
});

test('market index retries invalid bytes and reuses the verified index on return',async({page})=>{
 let requests=0;
 await page.route('**/data/market-index.json?*',async route=>{
   if(++requests===1)await route.fulfill({status:200,contentType:'application/json',body:'{}'});
   else await route.continue();
 });
 await page.goto('/#/market?view=records&period=2026-08');
 await expect(page.getByRole('alert').filter({hasText:'No counts are published'})).toBeVisible();
 await expect(page.locator('.market-kpis')).toHaveCount(0);
 await page.getByRole('button',{name:'Retry',exact:true}).click();
 await expect(page.locator('.market-kpis')).toBeVisible();
 const initial=await page.locator('.market-kpis').textContent();
 const pager=page.locator('.market-pager span');
 const all=await pager.innerText();
 const search=page.locator('.market-search input');
 await search.fill('definitely not a market record');
 await expect(pager).toHaveText('0 of 0 records');
 await expect(page.locator('.market-kpis')).toHaveText(initial!);
 await search.clear();
 await expect(pager).toHaveText(all);
 await page.evaluate(()=>{location.hash='#/overview';});
 await expect(page.locator('.market-kpis')).toHaveCount(0);
 await page.goBack();
 await expect(page).toHaveURL(/view=records&period=2026-08/);
 await expect(page.locator('.market-kpis')).toHaveText(initial!);
 expect(requests).toBe(2);
});

async function expectNativeOptionsToFit(filters:Locator){
 const dimensions=await filters.getByRole('combobox').evaluateAll(nodes=>nodes.map(node=>{
  const select=node as HTMLSelectElement;
  const copy=select.cloneNode(true) as HTMLSelectElement;
  copy.value=select.value;
  Object.assign(copy.style,{position:'fixed',visibility:'hidden',inlineSize:'max-content',minWidth:'0',maxWidth:'none'});
  select.after(copy);
  try{
   return {label:select.getAttribute('aria-label'),available:select.getBoundingClientRect().width,required:copy.getBoundingClientRect().width};
  }finally{copy.remove();}
 }));
 expect(dimensions).toHaveLength(4);
 for(const {label,available,required} of dimensions)expect(available+1,label??'Filter control').toBeGreaterThanOrEqual(required);
}

for(const width of [320,390,1440])test(`Market filter labels fit native controls and retain the category scope at ${width}px`,async({page},info)=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/market');
 const filters=page.locator('.market-filters[aria-label="Market filters"]');
 const category=filters.getByRole('combobox',{name:'FDA category',exact:true});
 const origin=filters.getByRole('combobox',{name:'Reported origin',exact:true});
 const source=filters.getByRole('combobox',{name:'Source archive',exact:true});
 await expect(page.getByLabel('Market cohort metrics')).toContainText('291,602');
 await expect(page.locator('.market-scope')).toContainText('Reviewed upstream data · not independent original-source replay');
 await expect(page.locator('.market-scope')).toContainText('FDA code industries 55, 56, 57 and 60–66; excludes ambiguous industry 54.');
 await expect(category.locator('option:checked')).toHaveText('All in cohort');
 await expect(category).toHaveValue('');
 expect(await category.locator('option').evaluateAll(nodes=>nodes.map(node=>(node as HTMLOptionElement).value))).toEqual([
  '','Pharmaceutical necessities','Antibiotics','Biologics','Drug products',
 ]);
 await expectNativeOptionsToFit(filters);
 if(width===1440){
  const rows=await filters.locator('select, button').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().bottom));
  expect(rows).toHaveLength(6);
  expect(Math.max(...rows)-Math.min(...rows)).toBeLessThanOrEqual(1);
 }
 await page.screenshot({path:info.outputPath(`market-${width}-default.png`)});
 // DejaVu Sans reproduces hosted Chromium's wider native option metrics locally.
 await page.addStyleTag({content:'.market-cohort-filters select{font-size:14px;font-family:"DejaVu Sans",system-ui,sans-serif}'});
 await expectNativeOptionsToFit(filters);
 await origin.selectOption('VC');
 await expect(page).toHaveURL('/#/market?origin=VC');
 await expect(origin.locator('option:checked')).toHaveText(/ \(VC\)$/);
 await expectNativeOptionsToFit(filters);
 await page.goBack();
 await expect(origin).toHaveValue('');
 await source.selectOption('2026-08');
 await expect(page).toHaveURL('/#/market?period=2026-08');
 await category.focus();
 await expect(category).toBeFocused();
 await category.press('ArrowDown');
 await expect(page).toHaveURL('/#/market?period=2026-08&category=Pharmaceutical+necessities');
 await expect(category.locator('option:checked')).toHaveText('Pharmaceutical necessities');
 await expect(page.getByLabel('Market cohort metrics')).toContainText('5,701');
 await expectNativeOptionsToFit(filters);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await filters.screenshot({path:info.outputPath(`market-${width}-long-native-options.png`)});
 if(width===320){
  const ready=page.waitForEvent('download');
  await filters.getByRole('button',{name:'Export cohort CSV',exact:true}).click();
  const file=await ready;
  expect(file.suggestedFilename()).toBe('pharm3r-fda-market-intersections.csv');
  const [header,...rows]=readFileSync((await file.path())!,'utf8').trim().split('\r\n');
  expect(header).toBe('source_archive,manufacturer_fei,fda_product_code,reported_origin,fda_disposition,source_week,fda_line_count,evidence_tier,upstream_commit');
  expect(rows).toHaveLength(1904);
  let count=0;
  for(const row of rows){
   const fields=row.split(',');
   expect(fields[0]).toBe('"2026-08"');
   expect(fields[2]).toMatch(/^"55[A-Z0-9]+"$/);
   expect(fields[7]).toBe('"reviewed-upstream"');
   count+=Number(fields[6].slice(1,-1));
  }
  expect(count).toBe(5701);
 }
 await page.goBack();
 await expect(page).toHaveURL('/#/market?period=2026-08');
 await expect(category).toHaveValue('');
 await page.goForward();
 await expect(category).toHaveValue('Pharmaceutical necessities');
 await filters.getByRole('button',{name:'Reset filters',exact:true}).click();
 await expect(page).toHaveURL('/#/market');
 await expect(category).toHaveValue('');
 await expect(page.getByLabel('Market cohort metrics')).toContainText('291,602');
});
