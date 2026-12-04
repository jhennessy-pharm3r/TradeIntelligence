import {test,expect} from '@playwright/test';

for(const width of [320,1440])test(`Product 360 explains scoped and broad search results at ${width}px`,async({page,context,baseURL})=>{
  const external:string[]=[];
  const errors:Error[]=[];
  const origin=new URL(baseURL!).origin;
  await context.route('**/*',req=>{
    const url=new URL(req.request().url());
    if(url.origin===origin)return req.continue();
    external.push(url.origin);
    return req.abort();
  });
  page.on('pageerror',error=>errors.push(error));
  await page.setViewportSize({width,height:900});
  const profile=page.getByRole('region',{name:'Product 360 source dossier'});
  const guidance=page.getByText('Enter an exact catalogue REF',{exact:false});
  const note=page.locator('.product-analytics-note').filter({hasText:'No exact dossier matches this search with the current filters.'});
  const jurisdiction=page.getByLabel('Evidence jurisdiction');
  const search=page.getByLabel('Search published evidence');
  const title=page.getByRole('heading',{name:'Product identity and registration evidence'});
  const caHash='/#/products?q=DEN180017&country=CA';
  const usHash='/#/products?q=DEN180017&country=US';

  await page.goto(caHash);
  await expect(title).toBeVisible();
  await expect(note).toBeVisible();
  await expect(note.getByRole('link')).toHaveCount(0);
  await expect(profile).toHaveCount(0);
  await expect(guidance).toHaveCount(0);
  await expect(page.getByRole('region',{name:'Canada · MDALL register'})).toBeVisible();
  await expect(page.getByRole('button',{name:/Canada · MDALL.*0 of 12 reviewed rows/})).toBeVisible();
  await expect(page.getByRole('region',{name:'FDA registration and listing directory'})).toHaveCount(0);

  await context.setOffline(true);
  await jurisdiction.selectOption('US');
  await expect(page).toHaveURL(usHash);
  await expect(note).toHaveCount(0);
  const dossier=profile.getByRole('article',{name:'FDA application dossier DEN180017',exact:true});
  await expect(dossier).toBeVisible();
  const source=dossier.getByRole('link',{name:'Open source record or register',exact:true});
  await expect(source).toHaveAttribute('href','#/products?country=US&at-products-cohort=denovo&at-products-observation=supporting-denovo%3ADEN180017');
  await source.press('Enter');
  await expect(page.getByRole('heading',{name:'FDA De Novo decisions register',exact:true})).toBeVisible();
  await expect(page.locator('[data-analytical-row="supporting-denovo:DEN180017"]')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(usHash);
  await expect(dossier).toBeVisible();

  const combination=dossier.getByRole('link',{name:'Open FDA listing combination',exact:true});
  await expect(combination).toHaveAttribute('href','#/products?country=US&at-stago-registration-directory-search=registration-index-0337&q=DEN180017');
  await combination.press('Enter');
  const directory=page.getByRole('region',{name:'FDA registration and listing directory'});
  await expect(directory.locator('[data-analytical-row]')).toHaveCount(1);
  await expect(directory.locator('[data-analytical-row="registration-index-0337"]')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(usHash);
  await page.goBack();
  await expect(page).toHaveURL(caHash);
  await expect(jurisdiction).toHaveValue('CA');
  await expect(search).toHaveValue('DEN180017');
  await expect(note).toBeVisible();
  await expect(profile).toHaveCount(0);

  await page.goto('/#/products?country=US');
  await expect(guidance).toBeVisible();
  await expect(note).toHaveCount(0);
  await search.fill('HemoSonics');
  await search.press('Enter');
  await expect(page).toHaveURL('/#/products?q=HemoSonics&country=US');
  await expect(note).toBeVisible();
  await expect(profile).toHaveCount(0);
  await expect(page.getByRole('button',{name:/FDA De Novo decisions.*1 of 1 reviewed rows/})).toBeVisible();
  await expect(directory.locator('[data-analytical-row="registration-index-0337"]')).toBeVisible();

  await search.fill('fixture-unmatched-360');
  await search.press('Enter');
  await expect(note).toBeVisible();
  await expect(profile).toHaveCount(0);
  await expect(page.getByRole('button',{name:/FDA De Novo decisions.*0 of 1 reviewed rows/})).toBeVisible();
  await expect(page.getByRole('link',{name:'Open FDA listing combination',exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});
