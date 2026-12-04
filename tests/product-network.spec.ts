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
  await expect(page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outside).toEqual([]);
});
