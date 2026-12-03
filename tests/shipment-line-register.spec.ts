import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
test('historical row register filters, counts, evidence and exports reconcile',async({page},testInfo)=>{
  await page.goto('/#/trade');
  const scope=page.locator('#shipment-line-register');
  await expect(scope.getByTestId('shipment-observation-count')).toHaveText('15,496');
  const table=scope.getByRole('region',{name:'Upstream FDA archive observations'});
  await expect(table).toContainText('15496');
  await scope.getByRole('region',{name:'FDA reported origin'}).getByRole('button',{name:/France/}).click();
  await table.getByRole('combobox',{name:'Match status',exact:true}).selectOption({label:'Exact manufacturer-FEI match'});
  await expect(scope.getByTestId('shipment-observation-count')).toHaveText('11,014');
  await expect(table).toContainText('11014');
  await table.getByRole('link',{name:/Inspect FDA archive observation/}).first().click();
  await expect(scope.getByRole('article',{name:'Selected archive observation'})).toContainText('Upstream reported');
  await expect(scope.getByRole('link',{name:'Original FDA monthly ZIP (new tab)'})).toHaveAttribute('href',/^https:\/\/datadashboard\.fda\.gov\//);
  await page.goBack();
  await expect(scope.getByRole('article',{name:'Selected archive observation'})).toHaveCount(0);
  const downloadPromise=page.waitForEvent('download');
  await table.getByRole('button',{name:'Export table JSON'}).click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toContain('shipment-line-observations-supporting');
  const payload=JSON.parse(await readFile(await download.path(),'utf8'));
  expect(payload.row_count).toBe(11014);
  expect(payload.filters.facets).toMatchObject({origin:'FR',match:'Exact manufacturer-FEI match'});
  expect(payload.rows.every((row:{values:Record<string,string>})=>row.values.origin==='FR'&&row.values.match==='Exact manufacturer-FEI match')).toBe(true);
  await page.setViewportSize({width:1440,height:900});
  const header=scope.locator('.shipment-head');
  const readableHeading=async()=>{
    const geometry=await header.evaluate(el=>{
      const heading=el.querySelector('h3')!, kicker=el.querySelector('p:first-child')!, description=el.querySelector('p:last-child')!;
      const box=el.getBoundingClientRect(), title=heading.getBoundingClientRect();
      const lineHeight=parseFloat(getComputedStyle(heading).lineHeight);
      return {display:getComputedStyle(el).display,widthRatio:title.width/box.width,lines:title.height/lineHeight,
        ordered:kicker.getBoundingClientRect().bottom<=title.top&&title.bottom<=description.getBoundingClientRect().top};
    });
    expect(geometry.display).toBe('block');
    expect(geometry.widthRatio).toBeGreaterThan(.9);
    expect(geometry.lines).toBeLessThanOrEqual(5);
    expect(geometry.ordered).toBe(true);
  };
  await readableHeading();
  const fei=table.locator('tbody tr').first().getByRole('cell').nth(1).locator('span:last-child');
  await expect(fei).toHaveText(/^\d{10}$/);
  expect(await fei.evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);return r.getClientRects().length;})).toBe(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440);
  await header.screenshot({path:testInfo.outputPath('shipment-header-desktop.png')});
  await table.locator('.analytical-scroll').screenshot({path:testInfo.outputPath('shipment-table-desktop.png')});
  await scope.scrollIntoViewIfNeeded();
  await page.screenshot({path:testInfo.outputPath('shipment-register-desktop.png')});
  await page.setViewportSize({width:320,height:844});
  await readableHeading();
  const kpis=scope.locator('.shipment-kpis');
  expect(await kpis.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(1);
  await header.screenshot({path:testInfo.outputPath('shipment-header-mobile.png')});
  await kpis.screenshot({path:testInfo.outputPath('shipment-kpis-mobile.png')});
  await scope.scrollIntoViewIfNeeded();
  await expect(scope.getByTestId('shipment-observation-count')).toHaveText('11,014');
  await page.screenshot({path:testInfo.outputPath('shipment-register-mobile.png')});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const columns=table.locator('details.analytical-columns');
  await columns.locator('summary').click();
  await expect(columns.locator('fieldset')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

});

// Both handlers run before hashchange can render. The second action must
// merge the first action's URL state, in either direction.
for(const chartFirst of [true,false])test('same-turn chart/table filters reconcile, chart first='+chartFirst,async({page})=>{
  await page.goto('/#/trade');
  const scope=page.locator('#shipment-line-register');
  await expect(scope.getByTestId('shipment-observation-count')).toHaveText('15,496');
  const table=scope.getByRole('region',{name:'Upstream FDA archive observations'});
  const origin=scope.getByRole('region',{name:'FDA reported origin'}).getByRole('button',{name:/France/});
  await expect(origin).toBeVisible();
  await scope.evaluate((el,first)=>{
    const button=Array.from(el.querySelectorAll<HTMLButtonElement>('.shipment-chart button')).find(b=>b.textContent?.includes('France'))!;
    const select=Array.from(el.querySelectorAll<HTMLSelectElement>('select')).find(s=>Array.from(s.options).some(o=>o.text==='Exact manufacturer-FEI match'))!;
    const applyMatch=()=>{select.value=Array.from(select.options).find(o=>o.text==='Exact manufacturer-FEI match')!.value;select.dispatchEvent(new Event('change',{bubbles:true}));};
    if(first){button.click();applyMatch();}else{applyMatch();button.click();}
  },chartFirst);
  await expect(scope.getByTestId('shipment-observation-count')).toHaveText('11,014');
  await expect(table).toContainText('11014');
  await expect(origin).toHaveAttribute('aria-pressed','true');
  await expect(table.getByRole('combobox',{name:'Match status',exact:true})).toHaveValue(JSON.stringify('Exact manufacturer-FEI match'));
  const params=new URLSearchParams(new URL(page.url()).hash.split('?')[1]);
  expect(params.get('at-shipment-line-observations-f-origin')).toBe(JSON.stringify('FR'));
  expect(params.get('at-shipment-line-observations-f-match')).toBe(JSON.stringify('Exact manufacturer-FEI match'));
  await page.goBack();
  await expect(scope.getByTestId('shipment-observation-count')).not.toHaveText('11,014');
  await page.goForward();
  await expect(scope.getByTestId('shipment-observation-count')).toHaveText('11,014');
});

test('direct original replay is filterable and distinct from canonical admissions',async({page},info)=>{
  await page.goto('/#/trade');
  const scope=page.locator('#shipment-line-register');
  await expect(scope.getByTestId('shipment-original-replay')).toContainText('379 selected observation locators checked');
  await expect(scope.getByTestId('shipment-original-replay')).toContainText('0 canonical admissions');
  const table=scope.getByRole('region',{name:'Upstream FDA archive observations'});
  await table.getByRole('combobox',{name:'Original source check',exact:true}).selectOption({label:'Original ZIP and selected fields checked'});
  await expect(scope.getByTestId('shipment-observation-count')).toHaveText('379');
  await table.getByRole('link',{name:/Inspect FDA archive observation/}).first().click();
  const detail=scope.getByRole('article',{name:'Selected archive observation'});
  await expect(detail).toContainText('Original ZIP and selected fields checked');
  await expect(detail).toContainText(/2021-04|2021-09|2023-02|2023-08/);
  await expect(scope.getByTestId('shipment-original-replay')).toContainText('3 months also reconciled');
  await detail.screenshot({path:info.outputPath('shipment-original-source-detail.png')});
  await page.goBack();
  await expect(scope.getByTestId('shipment-observation-count')).toHaveText('379');
});
