import {expect,test,type Locator,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';

async function download(page:Page,button:Locator){
  const [file]=await Promise.all([page.waitForEvent('download'),button.press('Enter')]);
  const path=await file.path();
  if(!path)throw Error('No local download');
  return readFile(path,'utf8');
}

for(const width of [320,1440])test('Evidence to Coverage uses separate review scope and restores the exact source table at '+width,async({page,context,baseURL})=>{
  const origin=new URL(baseURL!).origin,outside:string[]=[],errors:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin===origin)return r.continue();
    outside.push(u.origin);return r.abort();
  });
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width,height:900});
  const start='/#/evidence?q=Tcoag&country=US&at-evidence-sources-search=FDA&at-view=sources';
  await page.goto(start);
  const host=page.getByRole('region',{name:'Evidence registers',exact:true});
  const source=host.getByRole('region',{name:'Published source records',exact:true});
  const sourceQuery=source.getByLabel('Search this table',{exact:true});
  const coverage=host.getByRole('region',{name:'Source coverage gaps',exact:true});
  const journey=host.getByRole('complementary',{name:'Evidence and coverage shortcut',exact:true});
  const open=journey.getByRole('link',{name:'Check source coverage gaps',exact:true});
  const leave=journey.getByRole('link',{name:'Return to published source records',exact:true});
  await expect(sourceQuery).toHaveValue('FDA');
  const sourceCsv=source.getByRole('button',{name:'Export table CSV'});
  await expect(sourceCsv).toBeEnabled();
  await context.setOffline(true);
  const rawCsv=await download(page,sourceCsv);
  await expect(open).toHaveAccessibleDescription(/applied evidence filters are kept/);
  await open.press('Enter');
  await expect(coverage).toContainText('3 of 3 rows match');
  await expect(leave).toBeFocused();
  await expect(page.getByLabel('Search published evidence')).toHaveValue('Tcoag');
  await expect(page.getByRole('search').getByLabel('Evidence jurisdiction')).toHaveValue('US');
  const coverageURL=page.url();
  await page.goBack();
  await expect(page).toHaveURL(start);
  await expect(open).toBeFocused();
  await expect(sourceQuery).toHaveValue('FDA');
  await page.goForward();
  await expect(page).toHaveURL(coverageURL);
  const review=coverage.getByRole('link',{name:'Read source coverage review for Singapore',exact:true});
  await review.press('Enter');
  const detail=host.getByRole('article',{name:'Singapore · source coverage review',exact:true});
  await expect(detail).toBeFocused();
  await expect(detail).toContainText('Source locator:');
  await expect(detail).toContainText('Evidence still needed:');
  await expect(leave).toHaveAttribute('href',start.slice(1));
  await page.goBack();
  await expect(page).toHaveURL(coverageURL);
  await expect(review).toBeFocused();

  const reviewed=JSON.parse(await download(page,coverage.getByRole('button',{name:'Export table JSON'})));
  expect(reviewed).toMatchObject({cohort:'supporting',row_count:3,filters:{scope:{pageFiltersApplied:false}}});
  expect(JSON.stringify(reviewed)).not.toMatch(/coverage-return|Tcoag|at-evidence-sources-search/);
  expect(reviewed.rows.every((row:{detail_route:string})=>/^#\/evidence\?at-view=coverage&at-coverage-gap=/.test(row.detail_route))).toBe(true);
  await leave.press('Enter');
  await expect(page).toHaveURL(start);
  await expect(open).toBeFocused();
  await expect(sourceQuery).toHaveValue('FDA');
  expect(await download(page,sourceCsv)).toBe(rawCsv);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});

test('Evidence Coverage jumps return to Findings and hide on ambiguous and held scopes',async({page})=>{
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/evidence?country=US&at-published-evidence-size=10');
  const host=page.getByRole('region',{name:'Evidence registers',exact:true});
  const shortcut=host.getByRole('complementary',{name:'Evidence and coverage shortcut'});
  await shortcut.getByRole('link',{name:'Check source coverage gaps',exact:true}).press('Enter');
  await expect(shortcut.getByRole('link',{name:'Return to published findings',exact:true})).toHaveAttribute('href','#/evidence?country=US&at-published-evidence-size=10');
  await shortcut.getByRole('link',{name:'Return to published findings',exact:true}).press('Enter');
  await expect(page).toHaveURL('/#/evidence?country=US&at-published-evidence-size=10');
  for(const hash of [
    'at-view=held',
    'at-view=coverage',
    'at-view=sources&%61t-view=published',
    'q=first&%71=other',
    'q=first?truncated&country=US',
    'country=ZZ',
    'q='+('x'.repeat(161)),
    '%51=LOCAL-CASE-PROBE',
    'at-view=sources&at-evidence-sources-search='+('x'.repeat(161)),
    'at-view=coverage&at-coverage-return=https%3A%2F%2Fexample.com',
  ]){
    await page.goto('/#/evidence?'+hash);
    await expect(host).toBeVisible();
    await expect(shortcut).toHaveCount(0);
    await expect(page).toHaveURL('/#/evidence?'+hash);
  }
});

for(const width of [320,1440])test('Evidence shortcut does not transport unrelated or Coverage-only private query state at '+width,async({page,context})=>{
  await page.setViewportSize({width,height:900});
  const owned='q=Tcoag&country=US&at-evidence-sources-search=FDA&at-view=sources';
  const begin='/#/evidence?'+owned+'&private-unrelated=LOCAL_ARBITRARY&at-evidence-sources-private=LOCAL_UNKNOWN&at-published-evidence-search=LOCAL_FINDINGS&at-evidence-coverage-gaps-search=LOCAL_DORMANT';
  await page.goto(begin);
  const host=page.getByRole('region',{name:'Evidence registers',exact:true});
  const source=host.getByRole('region',{name:'Published source records',exact:true});
  const coverage=host.getByRole('region',{name:'Source coverage gaps',exact:true});
  const open=host.getByRole('link',{name:'Check source coverage gaps',exact:true});
  const leave=host.getByRole('link',{name:'Return to published source records',exact:true});
  await expect(source.getByLabel('Search this table')).toHaveValue('FDA');
  await expect(open).toHaveAttribute('href','#/evidence?q=Tcoag&country=US&at-evidence-sources-search=FDA&at-view=coverage&at-coverage-return=sources');
  await context.setOffline(true);
  await open.press('Enter');
  await expect(coverage.getByLabel('Search this table')).toHaveValue('');
  await expect(coverage).toContainText('3 of 3');
  await expect(leave).toBeFocused();
  const reviewSearch=coverage.getByLabel('Search this table');
  await reviewSearch.fill('LOCAL-COVERAGE-ONLY-PROBE');
  await reviewSearch.press('Enter');
  await expect(coverage).toContainText('0 of 3');
  const scopedCoverage=page.url();
  await expect(leave).toHaveAttribute('href','#/evidence?'+owned);
  await expect(host.getByRole('navigation',{name:'Evidence register view'}).getByRole('link',{name:'Published source records',exact:true}))
    .toHaveAttribute('href','#/evidence?'+owned);
  await leave.press('Enter');
  await expect(page).toHaveURL('/#/evidence?'+owned);
  await expect(open).toBeFocused();
  await expect(source.getByLabel('Search this table')).toHaveValue('FDA');
  await page.goBack();
  await expect(page).toHaveURL(scopedCoverage);
  await expect(reviewSearch).toHaveValue('LOCAL-COVERAGE-ONLY-PROBE');
});

for(const width of [320,1440])test('Coverage links use only applied owning-table values, not ignored raw controls at '+width,async({page,context})=>{
  await page.setViewportSize({width,height:900});
  const scope='/#/evidence?q=Tcoag&country=US';
  const malformed='at-evidence-sources-sort=%00LOCAL_INVALID_SORT&at-evidence-sources-direction=sideways&at-evidence-sources-f-publisher=LOCAL_INVALID_FACET&at-evidence-sources-columns=source,publisher,LOCAL_INVALID_COLUMN';
  const initial=scope+'&at-view=sources&'+malformed;
  const effective='at-evidence-sources-columns=source%2Cpublisher';
  const toMany=scope+'&'+effective+'&at-view=coverage&at-coverage-return=sources';
  const backTo=scope+'&'+effective+'&at-view=sources';
  await page.goto(initial);
  const host=page.getByRole('region',{name:'Evidence registers',exact:true});
  const source=host.getByRole('region',{name:'Published source records',exact:true});
  const coverage=host.getByRole('region',{name:'Source coverage gaps',exact:true});
  const open=host.getByRole('link',{name:'Check source coverage gaps',exact:true});
  const leave=host.getByRole('link',{name:'Return to published source records',exact:true});
  const downloadSource=source.getByRole('button',{name:'Export table JSON'});
  await source.getByText('Columns',{exact:true}).press('Enter');
  await expect(source.getByRole('checkbox',{name:'Publisher',exact:true})).toBeChecked();
  await expect(source.getByRole('checkbox',{name:'Source validation',exact:true})).not.toBeChecked();
  await expect(source.locator('[data-analytical-row]').getByText('U.S. Food and Drug Administration',{exact:true})).toBeVisible();
  await expect(open).toHaveAttribute('href',toMany.slice(1));
  await expect(host.getByRole('navigation',{name:'Evidence register view'}).getByRole('link',{name:'Source coverage gaps',exact:true}))
    .not.toHaveAttribute('href',/LOCAL_INVALID|sideways|%00/);
  await context.setOffline(true);
  const before=await download(page,downloadSource);
  expect(JSON.parse(before)).toMatchObject({fields:['source','publisher'],filters:{sort:null,facets:{}}});
  await open.press('Enter');
  await expect(page).toHaveURL(toMany);
  await expect(leave).toBeFocused();
  const precise=coverage.getByRole('link',{name:'Read source coverage review for Singapore',exact:true});
  await expect(precise).not.toHaveAttribute('href',/LOCAL_INVALID|sideways|%00/);
  await precise.press('Enter');
  await expect(host.getByRole('article',{name:'Singapore · source coverage review',exact:true})).toBeFocused();
  await expect(leave).toHaveAttribute('href',backTo.slice(1));
  await page.goBack();
  await expect(precise).toBeFocused();
  await leave.press('Enter');
  await expect(page).toHaveURL(backTo);
  await expect(open).toBeFocused();
  expect(await download(page,downloadSource)).toBe(before);
});
