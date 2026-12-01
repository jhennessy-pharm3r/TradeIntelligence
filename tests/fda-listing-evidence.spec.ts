import {expect,test} from '@playwright/test';

test('exact facility listing evidence stays within filtered Organization and needs no FDA access',async({page},testInfo)=>{
  const outbound:string[]=[];
  await page.setViewportSize({width:320,height:840});
  await page.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    outbound.push(route.request().url());
    return route.abort();
  });
  await page.goto('/#/organization?country=US');
  const facility=page.getByRole('region',{name:'FDA facility address records'});
  await facility.getByRole('link',{name:/2245451/}).click();
  const scope=facility.getByRole('region',{name:'FDA device listings: selected equipment'});
  await expect(scope).toBeVisible();
  await expect(scope.getByText(/12 ordinary-equipment listing records and 23 proprietary-name records as filed, representing 15 distinct/)).toBeVisible();
  const summary=scope.getByText('Read 12 FDA equipment listing records',{exact:true});
  await summary.focus();
  await summary.press('Enter');
  const list=scope.getByRole('list',{name:'Selected FDA equipment listings'});
  await expect(list.locator(':scope > li')).toHaveCount(12);
  await expect(scope.getByText(/117 exact listing links.*129 linked product-code rows/)).toBeVisible();
  await expect(scope.getByText(/105 listing records are outside/)).toBeVisible();
  await expect(scope.getByText(/do not establish FDA approval/)).toBeVisible();
  await list.getByText('FDA listing 847001: STA R Max 3',{exact:true}).click();
  const record=list.getByRole('list',{name:'Proprietary name rows'});
  for(const text of ['STA R Max 3','STA Compact MAX 3','Listing_Proprietary_Name.txt record']){
    await expect(record.getByText(text,{exact:text!=='Listing_Proprietary_Name.txt record'}).first()).toBeVisible();
  }
  await expect(list.getByText('registration_listing.txt record 206954; Listing_PCD.txt record 318807',{exact:true})).toBeVisible();
  await scope.getByText('Show four FDA archive fingerprints and links',{exact:true}).click();
  await expect(scope.getByRole('link',{name:/FDA .*\.txt ZIP/})).toHaveCount(4);
  await expect(scope.getByText('c0d406095edf807d4891f2e635ed1fad4b71ec31d65a9bf1a5930def65536d0e',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await testInfo.attach("selected FDA equipment at 320px",{body:await scope.screenshot(),contentType:"image/png"});
  await expect(page).toHaveURL(/country=US&record=fda-facility-2245451/);
  await page.reload();
  await expect(scope).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/organization\?country=US$/);
  await expect(scope).toHaveCount(0);
  await facility.getByRole('link',{name:/3001573851/}).click();
  await expect(scope).toHaveCount(0);
  expect(outbound).toEqual([]);
});
