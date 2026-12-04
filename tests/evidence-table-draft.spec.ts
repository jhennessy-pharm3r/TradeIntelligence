import {readFileSync} from 'node:fs';
import {expect,test} from '@playwright/test';

const sorted='/#/evidence?at-published-evidence-sort=record&at-published-evidence-direction=asc';
const draft='zzzzzzzzzz';

test('Evidence draft leaves the committed sort, export and Back scope unchanged until submit',async({page,context})=>{
  await page.setViewportSize({width:320,height:900});
  const outside:string[]=[];
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1')return route.continue();
    outside.push(url.origin);
    return route.abort();
  });
  await page.goto(sorted);
  const library=page.getByRole('region',{name:'Evidence registers',exact:true});
  const table=library.getByRole('region',{name:'Published findings',exact:true});
  const output=table.locator('.analytical-count');
  const rows=table.locator('[data-analytical-row]');
  const sort=table.getByLabel('Sort by');
  const search=table.getByRole('textbox',{name:'Search this table'});
  const json=table.getByRole('button',{name:'Export table JSON'});
  const ids=()=>rows.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-analytical-row')));
  await expect(output).toHaveText('122 of 122 rows match');
  await expect(rows).toHaveCount(25);
  const original=await ids();
  await context.setOffline(true);

  await search.pressSequentially(draft);
  await expect(search).toHaveValue(draft);
  await expect(page).toHaveURL(sorted);
  await expect(sort).toHaveValue('record:asc');
  await expect(output).toHaveText('122 of 122 rows match');
  expect(await ids()).toEqual(original);

  const download=page.waitForEvent('download');
  await json.click();
  const report=JSON.parse(readFileSync((await (await download).path())!,'utf8'));
  expect(report.row_count).toBe(122);
  expect(report.filters.tableSearchApplied).toBe(false);
  expect(report.filters.sort).toEqual({key:'record',direction:'asc'});
  expect(report.rows.slice(0,25).map((row:{row_id:string})=>row.row_id)).toEqual(original);
  expect(JSON.stringify(report)).not.toContain(draft);

  await search.press('Enter');
  await expect(output).toHaveText('0 of 122 rows match');
  await expect(json).toBeDisabled();
  await page.goBack();
  await expect(page).toHaveURL(sorted);
  await expect(search).toHaveValue('');
  await expect(sort).toHaveValue('record:asc');
  await expect(output).toHaveText('122 of 122 rows match');
  expect(await ids()).toEqual(original);
  expect(outside).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
