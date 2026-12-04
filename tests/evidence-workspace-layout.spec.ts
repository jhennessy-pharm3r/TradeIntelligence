import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';

for (const width of [320,1440]) test('Evidence workspace keeps measured denominators, gaps and exact repository separate at '+width,async({page,baseURL,context},testInfo)=>{
  const origin=new URL(baseURL!).origin,outside:string[]=[],errors:string[]=[];
  await context.route('**/*',route=>{
    const requestOrigin=new URL(route.request().url()).origin;
    if(requestOrigin===origin)return route.continue();
    outside.push(requestOrigin);return route.abort();
  });
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width,height:900});
  await page.goto('/#/evidence');
  const workspace=page.getByRole('region',{name:'Evidence, coverage & reconciliation',exact:true});
  const measured=workspace.getByRole('region',{name:'Measured source coverage',exact:true});
  const gaps=workspace.getByRole('region',{name:'Remaining high-priority gaps',exact:true});
  const repo=workspace.getByRole('region',{name:'Evidence registers',exact:true});
  const findings=repo.getByRole('region',{name:'Published findings',exact:true});
  const coverage=repo.getByRole('region',{name:'Source coverage gaps',exact:true});
  await expect(repo.getByRole('heading',{name:'Evidence Repository'})).toBeVisible();
  await expect(gaps.getByRole('listitem')).toHaveCount(3);
  await expect(gaps).toContainText('20,860 source rows checked; 0 standalone matches admitted.');
  await expect(gaps.getByText('Held',{exact:true})).toHaveCount(2);
  const assessed=measured.getByRole('progressbar',{name:'Fixed registry reviews with records assessed'});
  await expect(assessed).toHaveAttribute('value','1');
  await expect(assessed).toHaveAttribute('max','3');

  const originals=measured.getByRole('progressbar',{name:'Published sources with originals checked'});
  const download=async(buttonName:string,table=repo)=>{
    const [file]=await Promise.all([page.waitForEvent('download'),table.getByRole('button',{name:buttonName,exact:true}).press('Enter')]);
    return JSON.parse(await readFile((await file.path())!,'utf8'));
  };
  const findingsExport=await download('Export table JSON',findings);
  expect(findingsExport).toMatchObject({cohort:'canonical'});
  await expect(measured.getByText(String(findingsExport.row_count),{exact:true})).toBeVisible();
  await repo.getByRole('link',{name:'Published source records',exact:true}).press('Enter');
  const sourceRows=repo.getByRole('region',{name:'Published source records',exact:true});
  const sourcesExport=await download('Export table JSON',sourceRows);
  expect(sourcesExport).toMatchObject({cohort:'canonical'});
  await expect(originals).toHaveAttribute('max',String(sourcesExport.row_count));
  const verified=sourcesExport.rows.filter((row:{values:{source_class:string}})=>row.values.source_class==='Original bytes verified').length;
  await expect(originals).toHaveAttribute('value',String(verified));
  await page.goto('/#/evidence?q=Tcoag&country=US&at-view=sources');
  const scoped=await download('Export table JSON',sourceRows);
  expect(scoped.row_count).toBeGreaterThan(0);
  expect(scoped.row_count).toBeLessThan(sourcesExport.row_count);
  await expect(originals).toHaveAttribute('max',String(scoped.row_count));
  await expect(assessed).toHaveAttribute('max','3');

  await context.setOffline(true);
  const jump=repo.getByRole('link',{name:'Check source coverage gaps',exact:true});
  await jump.press('Enter');
  const check=coverage.getByRole('link',{name:'Read source coverage review for Hong Kong',exact:true});
  await check.press('Enter');
  const detail=repo.getByRole('article',{name:'Hong Kong · source coverage review',exact:true});
  await expect(detail).toBeFocused();
  await expect(detail).toContainText('Device model coverage was not assessed.');
  const reviewed=await download('Export table JSON',coverage);
  expect(reviewed).toMatchObject({cohort:'supporting',row_count:3,filters:{scope:{pageFiltersApplied:false}}});
  expect(JSON.stringify(reviewed)).not.toMatch(/coverage-return|Tcoag/);
  await page.goBack();
  await expect(check).toBeFocused();
  await page.goBack();
  await expect(jump).toBeFocused();
  await expect(page).toHaveURL('/#/evidence?q=Tcoag&country=US&at-view=sources');

  await page.evaluate(()=>{location.hash='/evidence?q=UNMATCHED-EVIDENCE-SCOPE-39871&at-view=sources';});
  await expect(measured).toContainText('No published sources match this scope.');
  await expect(originals).toHaveCount(0);
  await expect(assessed).toHaveAttribute('max','3');
  await page.evaluate(()=>{location.hash='/evidence';});
  await expect(originals).toHaveAttribute('max',String(sourcesExport.row_count));
  await expect(measured).toBeVisible();
  await workspace.locator('.evidence-coverage-layout').screenshot({path:testInfo.outputPath('source-coverage.png')});
  await expect.poll(async()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});
