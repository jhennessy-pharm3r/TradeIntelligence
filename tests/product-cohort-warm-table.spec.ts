import {readFileSync} from 'node:fs';
import {expect,test} from '@playwright/test';

test('Products warm table controls preserve current exact rows, source details, exports and page scope on Back',async({page,context})=>{
  await page.setViewportSize({width:320,height:900});
  const outside:string[]=[];
  await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.hostname==='127.0.0.1')return route.continue();
    outside.push(u.origin);
    return route.abort();
  });
  await page.goto('/#/products?at-products-cohort=italy');
  const panel=page.getByRole('region',{name:'Product identity and registration evidence'});
  const cohorts=panel.getByRole('list',{name:'Product evidence cohorts'});
  const table=panel.getByRole('region',{name:'Italy · Ministry of Health register'});
  const rows=table.locator('[data-analytical-row]');
  const filter=table.getByRole('textbox',{name:'Search this table'});
  const json=table.getByRole('button',{name:'Export table JSON'});
  const search=page.getByRole('search').getByLabel('Search published evidence');
  const count=()=>rows.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-analytical-row')));
  await expect(rows).toHaveCount(10);
  await expect(cohorts.getByRole('button').first()).toBeVisible();
  await context.setOffline(true);

  await filter.fill('ST GENESIA'); await filter.press('Enter');
  await expect(rows).toHaveCount(2);
  const selected=await count();
  const filteredHash=new URL(page.url()).hash;

  await table.getByLabel('Sort by').selectOption('identifier:desc');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText('1/2294393');
  const sorted=await count();
  expect([...sorted].sort()).toEqual([...selected].sort());

  await filter.fill('definitely not a reviewed identity'); await filter.press('Enter');
  await expect(rows).toHaveCount(0);
  await expect(json).toBeDisabled();
  await page.goBack();
  await expect(filter).toHaveValue('ST GENESIA');
  expect(await count()).toEqual(sorted);
  await page.goBack();
  await expect(page).toHaveURL('/'+filteredHash);
  expect(await count()).toEqual(selected);

  const download=page.waitForEvent('download');
  await json.click();
  const report=JSON.parse(readFileSync((await (await download).path())!,'utf8'));
  expect(report.cohort).toBe('supporting');
  expect(report.row_count).toBe(2);
  expect(report.filters.tableSearchApplied).toBe(true);
  expect(report.rows.map((row:{row_id:string})=>row.row_id)).toEqual(selected);
  expect(JSON.stringify(report)).not.toContain('definitely not a reviewed identity');

  const opener=table.getByRole('link',{name:/Read source details for 1\/2294393/});
  await opener.press('Enter');
  await expect(panel.getByRole('article',{name:'ST GENESIA',exact:true})).toBeFocused();
  await page.goBack();
  await expect(opener).toBeFocused();

  const pageScoped=new URL(page.url()).hash;
  await search.fill('not a reviewed page record'); await search.press('Enter');
  await expect(rows).toHaveCount(0);
  await expect(json).toBeDisabled();
  await page.goBack();
  await expect(page).toHaveURL('/'+pageScoped);
  await expect(filter).toHaveValue('ST GENESIA');
  await expect(rows).toHaveCount(2);
  expect(await count()).toEqual(selected);
  expect(outside).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
