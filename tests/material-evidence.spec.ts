import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

test('hardware evidence reverses from material to exact source and returns focus offline at 320 px',async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    outbound.push(route.request().url());return route.abort();
  });
  await page.setViewportSize({width:320,height:860});
  await page.goto('/#/products');
  const panel=page.getByRole('region',{name:'Documented hardware materials'});
  await expect(panel.locator('[data-analytical-row]')).toHaveCount(4);
  await context.setOffline(true);
  await panel.getByRole('combobox',{name:'Material',exact:true}).selectOption({label:'Steel'});
  await expect(panel.locator('[data-analytical-row]')).toHaveCount(1);
  const opener=panel.getByRole('link',{name:'Read steel evidence for REF 39430'});
  await expect(opener).toBeVisible();
  const exportPromise=page.waitForEvent('download');
  await panel.getByRole('button',{name:'Export table JSON'}).click();
  const result=JSON.parse(readFileSync((await (await exportPromise).path())!,'utf8'));
  expect(result.row_count).toBe(1);
  expect(result.rows[0].detail_route).toBe('#/products?record=product-vn-indexed-insert-39430');
  expect(result.filters.scope).toMatchObject({sourceAccess:'official-index',originalFingerprint:null,qualifiedRequirementLink:null});
  await opener.press('Enter');
  await expect(page.getByRole('heading',{name:'Indexed product insert facts'})).toBeVisible();
  const detail=page.getByRole('region',{name:'Indexed product insert facts'});
  await expect(detail).toContainText('original PDF was not retrieved');
  await expect(detail).toContainText('No qualified product-specific requirement link; not assessed.');
  await expect(detail.getByRole('link',{name:/Try original insert page 6/})).toHaveAttribute('href',/#page=6$/);
  await page.goBack();
  await expect(opener).toBeFocused();
  await expect(panel.getByRole('combobox',{name:'Material',exact:true})).toHaveValue('"Steel"');
  await page.goForward();
  await detail.getByRole('link',{name:'Compare documented hardware materials for REF 39430'}).press('Enter');
  await expect(panel.locator('[data-analytical-row]')).toHaveCount(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(outbound).toEqual([]);
});

test('plastic-only and exact accessory filters do not import unrelated evidence',async({page})=>{
  await page.goto('/#/products?country=VN');
  const panel=page.getByRole('region',{name:'Documented hardware materials'});
  await panel.getByRole('combobox',{name:'Material',exact:true}).selectOption({label:'Plastic'});
  await expect(panel.locator('[data-analytical-row]')).toHaveCount(3);
  await panel.getByRole('combobox',{name:'Exact REF',exact:true}).selectOption({label:'00801'});
  await expect(panel.locator('[data-analytical-row]')).toHaveCount(1);
  await panel.getByRole('link',{name:'Read plastic evidence for REF 00801'}).click();
  await expect(page.getByRole('region',{name:'Indexed product insert facts'})).toContainText('Not verified on this English page');
  await page.goto('/#/products?country=US');
  await expect(panel).toHaveCount(0);
});

for(const width of [320,1440])test(`exact reciprocal link owns focus on navigation and native history at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:860});
  await page.goto('/#/products');
  const panel=page.getByRole('region',{name:'Documented hardware materials'});
  const insert=page.getByRole('region',{name:'Indexed product insert facts'});
  const rowOpener=panel.getByRole('link',{name:'Read steel evidence for REF 39430'});
  const reverse=insert.getByRole('link',{name:'Compare documented hardware materials for REF 39430'});
  const registerHeading=panel.getByRole('heading',{name:'Documented hardware materials'});
  await rowOpener.press('Enter');
  await expect(page.locator('article.detail')).toBeFocused();
  await reverse.press('Enter');
  await expect(panel.locator('[data-analytical-row]')).toHaveCount(2);
  await expect(registerHeading).toBeFocused();
  await expect(page).toHaveURL(/#\/products\?country=VN&at-hardware-materials-f-ref=%2239430%22$/);
  await page.goBack();
  await expect(reverse).toBeFocused();
  await page.goForward();
  await expect(registerHeading).toBeFocused();
  await page.goBack();
  await expect(reverse).toBeFocused();
  await page.goBack();
  await expect(rowOpener).toBeFocused();
  await page.goForward();
  await expect(page.locator('article.detail')).toBeFocused();
  await expect(reverse).not.toBeFocused();
});

test('reciprocal focus persists only public REF and side, not dummy private fragment state',async({page})=>{
  const dummyQuery='Satellite';
  const dummyTableQuery='qa-note-private-dummy-72';
  const source='#/products?'+new URLSearchParams({q:dummyQuery,record:'product-vn-indexed-insert-39430',
    'at-hardware-materials-search':dummyTableQuery});
  const marker=()=>page.evaluate(()=>window.history.state?.tradeIntelligenceMaterialReverseHistory);
  const dumpState=()=>page.evaluate(()=>JSON.stringify(window.history.state));
  await page.goto('/'+source);
  const reverse=page.getByRole('link',{name:'Compare documented hardware materials for REF 39430'});
  const panel=page.getByRole('region',{name:'Documented hardware materials'});
  await reverse.press('Enter');
  await expect(panel.getByRole('heading',{name:'Documented hardware materials'})).toBeFocused();
  expect(await marker()).toEqual({ref:'39430',side:'register'});
  expect(await dumpState()).not.toContain(dummyTableQuery);
  expect(await dumpState()).not.toContain(dummyQuery);
  expect(await dumpState()).not.toContain('at-hardware-materials');
  const exportPromise=page.waitForEvent('download');
  await panel.getByRole('button',{name:'Export table JSON'}).click();
  const exported=readFileSync((await (await exportPromise).path())!,'utf8');
  expect(exported).not.toContain(dummyTableQuery);
  expect(JSON.parse(exported).rows.map((r:{detail_route:string})=>r.detail_route)).toEqual([
    '#/products?country=VN&record=product-vn-indexed-insert-39430',
    '#/products?country=VN&record=product-vn-indexed-insert-39430',
  ]);
  await page.goBack();
  await expect(reverse).toBeFocused();
  expect(new URL(page.url()).hash).toBe(source);
  expect(await marker()).toEqual({ref:'39430',side:'source'});
  expect(await dumpState()).not.toContain(dummyTableQuery);
  expect(await dumpState()).not.toContain(dummyQuery);
  expect(await dumpState()).not.toContain('at-hardware-materials');
  await page.goForward();
  await expect(panel.getByRole('heading',{name:'Documented hardware materials'})).toBeFocused();
  expect(await marker()).toEqual({ref:'39430',side:'register'});
});
