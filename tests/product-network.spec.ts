import {test,expect} from '@playwright/test';

for(const width of [320,1440])test('overview evidence network explains exact links and drills to source at '+width+'px',async({page,context})=>{
  const outside:string[]=[];
  await context.route('**/*',r=>{
    const host=new URL(r.request().url()).hostname;
    if(host==='127.0.0.1')return r.continue();
    outside.push(host);return r.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/overview');
  const graph=page.getByRole('region',{name:'Explore the Stago evidence network'});
  await expect(graph).toBeVisible();
  await graph.getByRole('button',{name:/FDA applications/}).click();
  await graph.getByRole('searchbox',{name:'Find within this record type'}).fill('K000528');
  await expect(graph.getByRole('button',{name:/K000528/})).toBeVisible();
  await graph.getByRole('button',{name:/K000528/}).click();
  await expect(graph).toContainText('The listing reports the same application number and primary FDA product code');
  await expect(graph).toContainText('not proof of current application ownership');
  await graph.getByRole('link',{name:'Open matching Product 360 dossiers for K000528'}).click();
  await expect(page).toHaveURL(/#\/products\?q=K000528&country=US$/);
  await expect(page.getByRole('region',{name:'Product 360 source dossier'})).toBeVisible();
  await page.goBack();
  await expect(graph).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outside).toEqual([]);
});


for(const width of [320,1440])test(`network refuses malformed scope and moves focus on exact record activation at ${width}px`,async({page,context,baseURL})=>{
  const origin=new URL(baseURL!).origin;
  const outside:string[]=[];
  await context.route('**/*',r=>{
    const requestOrigin=new URL(r.request().url()).origin;
    if(requestOrigin===origin)return r.continue();
    outside.push(requestOrigin);return r.abort();
  });
  await page.setViewportSize({width,height:900});
  const graph=page.getByRole('region',{name:'Explore the Stago evidence network'});
  const healthy='/#/overview?q=K212183&country=US';
  await page.goto(healthy);
  const detail=graph.locator('.pn-detail');
  await expect(graph).toContainText('Source jurisdiction: US');
  await expect(detail).toContainText('K212183');
  const chooseListing=detail.getByRole('button',{name:/registration-index-0251/});
  await expect(chooseListing).toBeVisible();
  await context.setOffline(true);
  await chooseListing.press('Enter');
  await expect(detail.getByRole('heading',{level:4})).toBeFocused();
  await expect(detail.getByRole('definition').filter({hasText:'registration-index-0251'})).toBeVisible();
  await detail.getByRole('button',{name:/K212183/}).press('Space');
  await expect(detail.getByRole('heading',{level:4})).toBeFocused();

  for(const href of [
    '/#/overview?q=K212183&country=US&country=CA',
    '/#/overview?q=K212183&country=ZZ',
    '/#/overview?q=K212183?&country=CA',
    '/#/overview?q=K212183&q=other&country=US',
    '/#/overview?q=K212183%ZZ&country=US',
    '/#/products?q=K212183?&country=CA',
  ]){
    await page.goto(href);
    await expect(graph.getByRole('status')).toContainText('can’t use these filters');
    await expect(graph.locator('svg,.pn-detail,.pn-records')).toHaveCount(0);
    await expect(graph.getByRole('link')).toHaveCount(1);
    await expect(graph.getByRole('link',{name:'Clear network filters',exact:true}))
      .toHaveAttribute('href',href.startsWith('/#/products')?'#/products':'#/overview');
  }
  await graph.getByRole('link',{name:'Clear network filters',exact:true}).press('Enter');
  await expect(page).toHaveURL('/#/products');
  await expect(graph.getByRole('status')).toHaveCount(0);
  await expect(graph.locator('.pn-records')).toBeVisible();

  await page.goto('/#/overview?q=K212183%3F&country=US');
  await expect(graph.getByRole('status')).toHaveCount(0);
  await expect(graph).toContainText('No admitted records match the selected scope');
  await page.goto(healthy);
  await expect(detail).toContainText('K212183');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outside).toEqual([]);
});

for(const width of [320,1440])test(`native Back restores the exact network caller and reader link at ${width}px`,async({page,context,baseURL})=>{
  const origin=new URL(baseURL!).origin;
  const outside:string[]=[];
  const errors:Error[]=[];
  page.on('pageerror',error=>errors.push(error));
  await context.route('**/*',r=>{
    const requestOrigin=new URL(r.request().url()).origin;
    if(requestOrigin===origin)return r.continue();
    outside.push(requestOrigin);return r.abort();
  });
  await page.setViewportSize({width,height:900});
  // Deliberately compare a clean document with an outer-query cleanup case.
  const caller=(width===320?'/?qa-only=LOCAL_FIXTURE_NOT_FOR_READER':'/')+'#/overview?q=K212183&country=US';
  await page.goto(caller);
  const graph=page.getByRole('region',{name:'Explore the Stago evidence network'});
  const detail=graph.locator('.pn-detail');
  const identifier=detail.getByRole('definition');
  await expect(detail).toContainText('K212183');
  await detail.getByRole('button',{name:/registration-index-0251/}).press('Enter');
  await expect(identifier.filter({hasText:'registration-index-0251'})).toBeVisible();
  const relatedAppSource=detail.getByRole('link',{name:/Open source reader for .*K212183$/});
  const sourceURL=origin+'/#/products?record=fda-decision-jpa-k212183';
  await expect(relatedAppSource).toHaveAttribute('href',sourceURL);
  await expect(relatedAppSource).toHaveAttribute('rel','noreferrer');
  await context.setOffline(true);
  await relatedAppSource.press('Enter');
  await expect(page).toHaveURL(sourceURL);
  await expect(graph).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(caller);
  await expect(identifier.filter({hasText:'registration-index-0251'})).toBeVisible();
  await expect(relatedAppSource).toBeFocused();
  await page.goForward();
  await expect(page).toHaveURL(sourceURL);
  await expect(graph).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(caller);
  await expect(relatedAppSource).toBeFocused();

  await detail.getByRole('button',{name:/K212183/}).press('Enter');
  const appDossier=detail.getByRole('link',{name:'Open matching Product 360 dossiers for K212183',exact:true});
  const dossierURL=origin+'/#/products?q=K212183&country=US';
  await expect(appDossier).toHaveAttribute('href',dossierURL);
  await appDossier.press('Enter');
  await expect(page).toHaveURL(dossierURL);
  await expect(page.getByRole('region',{name:'Product 360 source dossier'})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(caller);
  await expect(detail).toContainText('K212183');
  await expect(appDossier).toBeFocused();
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});
