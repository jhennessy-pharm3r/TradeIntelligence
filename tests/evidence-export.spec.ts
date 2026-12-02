import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test('production browser downloads the same publicly visible scoped findings as JSON and CSV without outbound calls',async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1')return route.continue();
    outbound.push(url.href);return route.abort();
  });
  await page.setViewportSize({width:320,height:820});
  const released=page.waitForResponse(/\/data\/release\.json\?v=[a-f0-9]{64}$/);
  await page.goto('/#/evidence?q=00801&country=VN');
  const {releaseId}=await(await released).json();
  const panel=page.getByRole('region',{name:'Download evidence in view'});
  const list=page.getByRole('region',{name:'Public evidence records'}).getByRole('list').first();
  await expect(panel.getByRole('button',{name:'Download JSON'})).toBeEnabled();
  const scopedLinks=await list.getByRole('link').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')));
  const scopeIds=scopedLinks.map(href=>new URLSearchParams(href?.split('?')[1]).get('record'));
  expect(scopeIds.length).toBeGreaterThan(1);
  await expect(panel).toContainText(scopeIds.length+' findings available to download.');
  await list.getByRole('link').first().click();
  await expect(page.getByRole('link',{name:'Close detail'})).toBeVisible();

  const jsonButton=panel.getByRole('button',{name:'Download JSON'});
  await jsonButton.focus();
  const [jsonDownload]=await Promise.all([page.waitForEvent('download'),jsonButton.press('Enter')]);
  expect(jsonDownload.suggestedFilename()).toBe('pharm3r-evidence-'+releaseId+'.json');
  const json=JSON.parse(await readFile((await jsonDownload.path())!,'utf8'));
  expect(json.schema_version).toBe('1');
  expect(json.release_id).toBe(releaseId);
  expect(json.row_count).toBe(scopeIds.length);
  expect(json.rows.map((row:{claim_id:string})=>row.claim_id)).toEqual(scopeIds);
  for(const row of json.rows){
    expect(row.jurisdiction).toBe('VN');
    expect(row.evidence_route).toMatch(/^#\/evidence\?country=VN&record=/);
    expect(row.source_url).toMatch(/^https:/);
    expect(row).not.toHaveProperty('finding');
    expect(row).not.toHaveProperty('insertScope');
  }
  const csvButton=panel.getByRole('button',{name:'Download CSV'});
  const [csvDownload]=await Promise.all([page.waitForEvent('download'),csvButton.click()]);
  expect(csvDownload.suggestedFilename()).toBe('pharm3r-evidence-'+releaseId+'.csv');
  const csv=await readFile((await csvDownload.path())!,'utf8');
  expect(csv.startsWith('\ufeff"release_id","claim_id","topic","reported_grain","jurisdiction"')).toBe(true);
  expect(csv.trimEnd().split('\r\n').map(line=>line.split(',')[1])).toEqual(['"claim_id"',...scopeIds.map(id=>'"'+id+'"')]);
  expect(csv).not.toContain('q=00801');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  const search=page.getByRole('search');
  await search.getByLabel('Search published evidence').fill('ZZZ_NO_MATCH_536');
  await search.getByRole('button',{name:'Search',exact:true}).click();
  await expect(panel).toContainText('No files are available to download.');
  await expect(jsonButton).toBeDisabled();
  await expect(csvButton).toBeDisabled();
  await page.goBack();
  await expect(panel).toContainText(scopeIds.length+' findings available to download.');
  await expect(jsonButton).toBeEnabled();
  const link=json.rows[0].evidence_route;
  await page.goto('/'+link);
  await expect(page.getByRole('link',{name:'Close detail'})).toBeVisible();
  expect(outbound).toEqual([]);
});
