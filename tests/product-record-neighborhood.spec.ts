import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`record neighborhood shows reversible direct FDA evidence at ${width}px`,async({page,context,baseURL},info)=>{
  const origin=new URL(baseURL!).origin,outside:string[]=[],errors:string[]=[];
  await context.route('**/*',request=>{
    const target=new URL(request.request().url()).origin;
    if(target===origin)return request.continue();
    outside.push(target);return request.abort();
  });
  page.on('pageerror',error=>errors.push(error.name));
  await page.setViewportSize({width,height:900});
  const overview='/#/overview?q=K212183&country=US';
  await page.goto(overview);
  const graph=page.getByRole('region',{name:'Explore the Stago evidence network',exact:true});
  const inspector=graph.locator('.pn-detail');
  const neighborhood=inspector.locator('details.prn-neighborhood');
  const summary=neighborhood.locator('summary');
  const branches=neighborhood.getByRole('list',{name:'Direct neighboring records',exact:true});
  await expect(summary).toContainText('2 direct records');
  await expect(branches).not.toBeVisible();
  await context.setOffline(true);
  await summary.press('Enter');
  await expect(branches.getByRole('listitem')).toHaveCount(2);
  await expect(neighborhood).toContainText('Source jurisdiction: US');
  await expect(neighborhood).toContainText('not product equivalence, shipments or regulatory applicability');
  await expect(branches).toContainText('The listing reports the same application number and primary FDA product code');
  await expect(neighborhood).toContainText('Showing 2 of 2 direct records across 2 documented links.');
  await expect(neighborhood.getByRole('link')).toHaveCount(0);
  await neighborhood.screenshot({path:info.outputPath('direct-record-neighborhood-'+width+'.png')});

  const listing=branches.getByRole('button',{name:/registration-index-0251$/});
  const neighbor=branches.getByRole('button',{name:/registration-index-0260$/});
  await expect(neighbor).toBeVisible();
  await listing.press('Enter');
  await expect(inspector.getByRole('heading',{level:4})).toBeFocused();
  await expect(summary).toContainText('1 direct record');
  await expect(branches.getByRole('listitem')).toHaveCount(1);
  await expect(branches.getByRole('button',{name:/K212183$/})).toBeVisible();
  await expect(branches.getByRole('button',{name:/registration-index-0260$/})).toHaveCount(0);
  await branches.getByRole('button',{name:/K212183$/}).press('Space');
  await expect(inspector.getByRole('heading',{level:4})).toBeFocused();
  await expect(branches.getByRole('listitem')).toHaveCount(2);

  const existingSource=inspector.locator(':scope > .pn-actions').getByRole('link',{name:/Open source reader for .*K212183$/});
  await expect(existingSource).toHaveAttribute('href',origin+'/#/products?record=fda-decision-jpa-k212183');
  await existingSource.press('Enter');
  await expect(page).toHaveURL('/#/products?record=fda-decision-jpa-k212183');
  await page.goBack();
  await expect(page).toHaveURL(overview);
  await expect(existingSource).toBeFocused();
  await expect(summary).toBeVisible();

  await page.goto('/#/overview?q=3004737529&country=US');
  await graph.getByRole('button',{name:/FDA establishments/}).press('Enter');
  await expect(summary).toContainText('10 direct records');
  await summary.press('Enter');
  await expect(neighborhood).toContainText('Showing 6 of 10 direct records across 10 documented links.');
  await expect(branches.getByRole('listitem')).toHaveCount(6);
  await expect(inspector.locator('ul.pn-connections > li')).toHaveCount(10);

  await page.goto('/#/overview?q=K212183&country=CA');
  await expect(graph).toContainText('No admitted records match the selected scope');
  await expect(neighborhood).toHaveCount(0);
  await page.goto('/#/overview?q=K212183&country=US&country=CA');
  await expect(graph.getByRole('status')).toContainText('can’t use these filters');
  await expect(neighborhood).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});
