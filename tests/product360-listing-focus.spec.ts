import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('same-token listing evidence restores only its exact FEI opener on native Back at '+width+'px',async({page,context,baseURL},info)=>{
  const origin=new URL(baseURL!).origin,outside:string[]=[],errors:string[]=[];
  await context.route('**/*',request=>{
    if(new URL(request.request().url()).origin===origin)return request.continue();
    outside.push(request.request().url());return request.abort();
  });
  page.on('pageerror',error=>errors.push(error.name));
  await page.setViewportSize({width,height:900});
  const source=baseURL!+'#/products?q=00973&country=US';
  await page.goto(source);
  const profile=page.getByRole('region',{name:'Product 360 source dossier',exact:true});
  const cards=profile.getByRole('article',{name:'FDA listing reference token 00973',exact:true});
  const dsrv=cards.filter({hasText:'DSRV, INC.'}).getByRole('link',{name:'Open FDA listing combination',exact:true});
  const tcoag=cards.filter({hasText:'TCOAG IRELAND LIMITED'}).getByRole('link',{name:'Open FDA listing combination',exact:true});
  await expect(cards).toHaveCount(2);
  await expect(dsrv).toBeVisible();
  await expect(tcoag).toBeVisible();
  await context.setOffline(true);

  const directory=page.getByRole('region',{name:'FDA registration and listing directory',exact:true});
  for(const [opener,other,row] of [[dsrv,tcoag,'registration-index-0332'],[tcoag,dsrv,'registration-index-0347']] as const){
    const target='#/products?country=US&at-stago-registration-directory-search='+row;
    await expect(opener).toHaveAttribute('href',target);
    await opener.press('Enter');
    await expect(page).toHaveURL(baseURL!+target);
    await expect(directory.locator('[data-analytical-row]')).toHaveCount(1);
    await expect(directory.locator('[data-analytical-row="'+row+'"]')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(source);
    await expect(cards).toHaveCount(2);
    await expect(opener).toBeFocused();
    await expect(other).not.toBeFocused();
    await page.goForward();
    await expect(page).toHaveURL(baseURL!+target);
    await expect(directory.locator('[data-analytical-row="'+row+'"]')).toBeVisible();
    await page.goBack();
    await expect(opener).toBeFocused();
  }
  await profile.screenshot({path:info.outputPath('product360-exact-listing-return-'+width+'.png')});
  // A copied/direct destination does not create an opener ticket.
  await page.getByLabel('Search published evidence').focus();
  await page.evaluate(()=>{location.hash='#/products?country=US&at-stago-registration-directory-search=registration-index-0332';});
  await expect(directory.locator('[data-analytical-row="registration-index-0332"]')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(source);
  await expect(dsrv).not.toBeFocused();
  await expect(tcoag).not.toBeFocused();
  await page.evaluate(()=>{location.hash='#/products?q=00973&country=CA';});
  await expect(cards).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outside).toEqual([]);expect(errors).toEqual([]);
});
