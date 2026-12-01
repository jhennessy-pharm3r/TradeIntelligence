import {expect,test} from '@playwright/test';
test('desktop executive questions drill to original evidence and preserve browser history',async({page})=>{
  await page.goto('/');
  await expect(page.getByRole('region',{name:'Executive questions'}).getByRole('link')).toHaveCount(6);
  await page.getByRole('link',{name:/What does the group make and sell/}).click();
  await page.getByRole('link',{name:/FDP Assay-20 Test Kit/}).click();
  await expect(page.getByRole('heading',{name:'FDP Assay-20 Test Kit'})).toBeVisible();
  await expect(page.getByRole('article',{name:'FDP Assay-20 Test Kit'})).toBeFocused();
  await expect(page.getByRole('link',{name:/open original source/i})).toHaveAttribute('href',/ID=K852848$/);
  await page.reload();
  await expect(page.getByRole('heading',{name:'FDP Assay-20 Test Kit'})).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading',{name:'Products & materials'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'FDP Assay-20 Test Kit'})).toHaveCount(0);
  await page.screenshot({path:'test-results/desktop-products.png',fullPage:true});
});
test('mobile search/filter and unavailable coverage do not fabricate records',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/overview?country=US');
  await page.getByLabel('Search published evidence').fill('k852848');
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:/Global trade/}).click();
  await expect(page).toHaveURL(/#\/trade\?q=k852848&country=US/);
  await expect(page.getByText('No published records match these filters.',{exact:false})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.goBack();
  await expect(page.getByRole('link',{name:/FDP Assay-20 Test Kit/})).toBeVisible();
  await page.screenshot({path:'test-results/mobile-overview.png',fullPage:true});
});
test('malformed release is not rendered',async({page})=>{
  await page.route('**/data/release.json',route=>route.fulfill({json:{schemaVersion:'untrusted'}}));
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('could not be loaded');
  await expect(page.getByText('FDP Assay-20 Test Kit')).toHaveCount(0);
});

test('catalogue reference drills into distinct documented roles, not shipments',async({page})=>{
  await page.goto('/#/products?q=00801');
  await page.getByRole('link',{name:/STA-Maxi Reducer/}).click();
  await expect(page.getByRole('heading',{name:'Same catalogue reference: 00801'})).toBeVisible();
  await page.getByRole('link',{name:'Tcoag Deutschland GmbH: manufacturing establishment',exact:true}).click();
  await expect(page).toHaveURL(/#\/partners\?q=00801&record=partner-tcoag-makes-00801/);
  await expect(page.getByText('Official indexed record; direct-file download not verified')).toBeVisible();
  await expect(page.getByText(/not evidence of any specific shipment/)).toBeVisible();
  await page.getByRole('link',{name:'Diagnostica Stago S.A.S.: device owner',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Diagnostica Stago S.A.S.: device owner'})).toBeVisible();
  await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:/Global trade/}).click();
  await expect(page.getByText(/No published records match these filters/)).toBeVisible();
});
