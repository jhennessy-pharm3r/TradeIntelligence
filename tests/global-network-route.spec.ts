import {expect,test} from '@playwright/test';

const origin='#/organization?q=K000528&country=US&geo=DE&org-view=facilities';
const scoped='#/global-network?q=K000528&country=US&geo=DE';
const destination='#/products?q=K000528&country=US';

for(const width of [320,1440])test('Network uses one existing graph, scoped keyboard investigation and native Back at '+width,async({page,context,baseURL})=>{
  const allowed=new URL(baseURL!).origin,outside:string[]=[];
  await context.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin===allowed)return r.continue();
    outside.push(url.origin);return r.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/'+origin);
  const exactNav=page.getByRole('navigation',{name:'Main navigation',exact:true});
  const opener=exactNav.getByRole('link',{name:'Global network',exact:true});
  const heading=page.getByRole('heading',{name:'Global knowledge graph',exact:true,level:1});
  const graph=page.getByRole('region',{name:'Explore the Stago evidence network',exact:true});
  const field=page.getByLabel('Search published evidence');
  const jurisdictions=page.getByLabel('Evidence jurisdiction');
  await expect(opener).toHaveAttribute('href',scoped);
  await opener.press('Enter');
  await expect(page).toHaveURL('/'+scoped);
  await expect(heading).toBeFocused();
  await expect(opener).toHaveAttribute('aria-current','page');
  await expect(page.locator('[data-public-workspace-picker]')).toHaveValue('global-network');
  await expect(graph).toHaveCount(1);
  await expect(field).toHaveValue('K000528');
  await expect(jurisdictions).toHaveValue('US');
  await expect(page.getByText(/Atlas geography: Germany/)).toContainText('does not filter the network');
  await graph.getByRole('button',{name:/FDA applications/}).press('Enter');
  await graph.getByRole('button',{name:/K000528/}).press('Enter');
  const exactLink=graph.getByRole('link',{name:'Open matching Product 360 dossiers for K000528'});
  await expect(exactLink).toHaveAttribute('href',allowed+'/'+destination);
  await exactLink.press('Enter');
  await expect(page).toHaveURL('/'+destination);
  await expect(page.getByRole('region',{name:'Product 360 source dossier'})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('/'+scoped);
  await expect(heading).toBeVisible();
  await expect(graph).toBeVisible();
  await expect(field).toHaveValue('K000528');
  await expect(jurisdictions).toHaveValue('US');

  await field.fill('missing-scope-sentinel');
  await field.press('Enter');
  await expect(page).toHaveURL('/#/global-network?q=missing-scope-sentinel&country=US&geo=DE');
  await expect(graph).toContainText('No admitted records match the selected scope');
  await expect(field).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL('/'+scoped);
  await expect(field).toHaveValue('K000528');
  await expect(field).toBeFocused();
  await page.reload();
  await expect(page).toHaveURL('/'+scoped);
  await expect(heading).toBeFocused();
  await expect(graph).toBeVisible();
  await expect(field).toHaveValue('K000528');
  await expect(jurisdictions).toHaveValue('US');
  await page.goBack();
  await expect(page).toHaveURL('/'+origin);
  await expect(page.getByRole('heading',{name:'Facilities & Operations',level:1})).toBeVisible();
  await expect(page.locator('.app-more nav a[aria-current]')).toHaveText('Facilities & Operations');
  await page.goForward();
  await expect(page).toHaveURL('/'+scoped);
  await expect(graph).toBeVisible();
  expect(outside).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

for(const width of [320,1440])test('Network deep-link errors show no broad graph or private query; legacy views stay usable '+width,async({page,context,baseURL})=>{
  const allowed=new URL(baseURL!).origin,outside:string[]=[];
  await context.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin===allowed)return r.continue();
    outside.push(url.origin);return r.abort();
  });
  await page.setViewportSize({width,height:900});
  const graph=page.getByRole('region',{name:'Explore the Stago evidence network',exact:true});
  const dataRequests:string[]=[];
  page.on('request',r=>{const path=new URL(r.url()).pathname;if(path.startsWith('/data/'))dataRequests.push(path);});
  for(const hash of [
    '#/global-network?q=K000528&q=secret-not-for-display',
    '#/global-network?country=US&%63ountry=CA',
    '#/global-network?record=secret-not-for-display',
    '#/global-network?geo=DE&geo=US',
    '#/global-network?country=us',
    '#/global-network?q=++',
    '#/global-network?Q=hidden-case-variant',
    '#/global-network?geo=ZZ',
    '#/global-network/subroute?q=secret-not-for-display',
  ]){
    await page.goto('/'+hash);
    await expect(page.getByRole('heading',{name:'Global knowledge graph',exact:true,level:1})).toBeVisible();
    await expect(page.getByRole('alert')).toContainText('No network records are shown.');
    await expect(graph).toHaveCount(0);
    await expect(page.getByRole('search')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('secret-not-for-display');
  }
  expect(dataRequests).toEqual([]);
  await page.getByRole('link',{name:'Reset network filters',exact:true}).press('Enter');
  await expect(page).toHaveURL('/#/global-network');
  await expect(page.getByRole('heading',{name:'Global knowledge graph',exact:true,level:1})).toBeFocused();
  await expect(graph).toBeVisible();
  expect(dataRequests).toEqual(['/data/release.json']);
  for(const [route,title] of [
    ['#/organization?q=2245451&country=US','Organization'],
    ['#/organization?q=2245451&country=US&org-view=facilities','Facilities & Operations'],
    ['#/trade?q=Tcoag&country=US','Global trade'],
  ]){
    await page.goto('/'+route);
    await expect(page.getByRole('heading',{name:title,exact:true,level:1})).toBeVisible();
    await expect(page).toHaveURL('/'+route);
    await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('US');
    await expect(graph).toHaveCount(0);
  }
  await page.goto('/#/global-network?country=AQ');
  await expect(page.getByRole('alert')).toContainText('No network records are shown.');
  await expect(graph).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Reset network filters',exact:true})).toHaveAttribute('href','#/global-network');
  expect(outside).toEqual([]);
});

test('compact picker opens one scoped Network workspace from Products without its reader params',async({page})=>{
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/products?q=K000528&country=US');
  await page.locator('[data-public-workspace-picker]').selectOption('global-network');
  await expect(page).toHaveURL('/#/global-network?q=K000528&country=US');
  await expect(page.getByRole('heading',{name:'Global knowledge graph',level:1})).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL('/#/products?q=K000528&country=US');
  await expect(page.getByLabel('Search published evidence')).toHaveValue('K000528');
});

for(const width of [320,1440])test('Network reader Back restores the exact prior ordinary record and opener at '+width,async({page,context,baseURL})=>{
  const host=new URL(baseURL!).origin,outside:string[]=[],errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await context.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin===host)return r.continue();
    outside.push(url.origin);return r.abort();
  });
  await page.setViewportSize({width,height:900});
  const caller=(width===320?'/?caller_only=LOCAL_NETWORK_FIXTURE':'/')+
    '#/global-network?q=K212183&country=US&geo=DE';
  await page.goto(caller);
  const graph=page.getByRole('region',{name:'Explore the Stago evidence network',exact:true});
  const detail=graph.locator('.pn-detail');
  await expect(detail).toContainText('K212183');
  const field=page.getByLabel('Search published evidence');
  await expect(field).toHaveValue('K212183');
  await detail.getByRole('button',{name:/registration-index-0251/}).press('Enter');
  const filedIdentifier=detail.getByRole('definition').filter({hasText:'registration-index-0251'});
  await expect(filedIdentifier).toBeVisible();
  const source=detail.getByRole('link',{name:/Open source reader for .*K212183$/});
  const sourceURL=host+'/#/products?record=fda-decision-jpa-k212183';
  await expect(source).toHaveAttribute('href',sourceURL);
  await expect(source).toHaveAttribute('rel','noreferrer');
  await context.setOffline(true);
  await source.press('Enter');
  await expect(page).toHaveURL(sourceURL);
  await expect(page.getByRole('region',{name:'FDA decision letter: page 1',exact:true})).toBeVisible();
  await expect(graph).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(caller);
  await expect(filedIdentifier).toBeVisible();
  await expect(source).toBeFocused();
  await page.goForward();
  await expect(page).toHaveURL(sourceURL);
  await expect(graph).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(caller);
  await expect(source).toBeFocused();
  await expect(field).toHaveValue('K212183');
  await expect(page.getByText(/Atlas geography: Germany/)).toBeVisible();

  await detail.getByRole('button',{name:/K212183/}).press('Enter');
  const dossier=detail.getByRole('link',{name:'Open matching Product 360 dossiers for K212183',exact:true});
  const dossierURL=host+'/#/products?q=K212183&country=US';
  await expect(dossier).toHaveAttribute('href',dossierURL);
  await expect(dossier).toHaveAttribute('rel','noreferrer');
  await dossier.press('Enter');
  await expect(page).toHaveURL(dossierURL);
  await expect(page.getByRole('region',{name:'Product 360 source dossier',exact:true})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(caller);
  await expect(dossier).toBeFocused();
  await expect(detail.getByRole('definition').filter({hasText:'K212183'})).toBeVisible();
  await expect(field).toHaveValue('K212183');
  await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('US');
  expect(errors).toEqual([]);
  expect(outside).toEqual([]);
});
