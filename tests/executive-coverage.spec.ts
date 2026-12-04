import {expect,test} from '@playwright/test';

const title='What we found, and what’s still unknown';

test('coverage carries filters into supporting evidence and keeps customs source metadata separate',async({page})=>{
  await page.goto('/#/overview?q=00801&country=VN');
  const coverage=page.getByRole('region',{name:title});
  await expect(coverage).toContainText('reflect your search and jurisdiction filters');
  const org=coverage.getByRole('link',{name:'Organization',exact:true});
  const products=coverage.getByRole('link',{name:'Products & materials'});
  const trade=coverage.getByRole('link',{name:'FDA refusals and trade coverage'});
  const ref=coverage.getByRole('link',{name:'Regulatory and customs source coverage'});
  const sources=coverage.getByRole('link',{name:'Check sources in the Evidence Library'});
  for(const [link,scope] of [[org,'organization'],[products,'products'],[trade,'trade'],[sources,'evidence']] as const)
    await expect(link).toHaveAttribute('href','#/'+scope+'?q=00801&country=VN');
  await expect(org.locator('..')).toContainText('2 documented findings');
  await expect(products.locator('..')).toContainText('1 documented finding');
  await expect(trade.locator('..')).toContainText('No FDA refusal lines match these filters');
  await expect(coverage).toContainText('Across the release, regardless of filters');
  await org.focus();
  await page.keyboard.press('Tab');
  await expect(products).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading',{level:1,name:'Products & materials'})).toBeVisible();
  await expect(page.getByLabel('Search published evidence')).toHaveValue('00801');
  await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('VN');
  await page.goBack();
  await expect(coverage).toBeVisible();
  await expect(ref).toHaveAttribute('href','#/regulatory-sources');
  await expect(coverage.getByRole('link',{name:'Historical USITC tariff reference'})).toHaveCount(0);
  await ref.click();
  await expect(page).toHaveURL('/#/regulatory-sources');
  const register=page.getByRole('region',{name:'Regulatory source coverage',exact:true});
  await register.getByLabel('Search public source metadata').fill('USITC Harmonized Tariff Schedule archive');
  await register.getByRole('button',{name:'Read USITC Harmonized Tariff Schedule archive',exact:true}).press('Enter');
  const source=register.getByRole('article',{name:'USITC Harmonized Tariff Schedule archive'});
  await expect(source).toContainText('Bibliographic metadata and official link only');
  await expect(source).toContainText('No tariff line, chapter 99 analysis, duty, exclusion, preference or product classification assessed.');
  await expect(page.getByLabel('Exact 10-digit HTSUS statistical code')).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL('/#/regulatory-sources');
  await page.goBack();
  await expect(sources).toBeVisible();
  await expect(page).toHaveURL(/#\/overview\?q=00801&country=VN$/);
});

test('320px coverage explains zero results, keeps audit routes and works without outbound calls',async({page,context},testInfo)=>{
  await page.setViewportSize({width:320,height:720});
  const outbound:string[]=[];
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1')return route.continue();
    outbound.push(url.href);
    return route.abort();
  });
  await page.goto('/#/overview?q=NO_MATCH_EXECUTIVE_COVERAGE');
  const coverage=page.getByRole('region',{name:title});
  await expect(coverage.getByText(/No findings match these filters/)).toHaveCount(2);
  await expect(coverage).toContainText('No FDA refusal lines match these filters');
  await expect(coverage).toContainText('Shipment volumes and refusal rates are not measured');
  await expect(coverage).toContainText('does not prove no activity, exposure or obligation');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const mobile=testInfo.outputPath('executive-coverage-mobile.png');
  await coverage.screenshot({path:mobile,animations:'disabled'});
  await testInfo.attach('Executive coverage at 320px, no matches',{path:mobile,contentType:'image/png'});
  await coverage.getByRole('link',{name:'Check sources in the Evidence Library'}).click();
  await expect(page.getByRole('heading',{name:'Evidence library',level:1})).toBeVisible();
  await expect(page.getByText('No public sources match these filters.')).toBeVisible();
  await page.goBack();
  await expect(coverage).toBeVisible();
  expect(outbound).toEqual([]);
});

test('unfiltered company and archive counts reconcile to release data, not reference totals',async({page},testInfo)=>{
  const response=page.waitForResponse(/\/data\/release\.json\?v=[a-f0-9]{64}$/);
  await page.goto('/#/overview');
  const release=await(await response).json();
  const coverage=page.getByRole('region',{name:title});
  await expect(coverage).toContainText('not all Stago activity');
  for(const [topic,label] of [['organization','Organization'],['products','Products & materials']])
    await expect(coverage.getByRole('link',{name:label,exact:true}).locator('..')).toContainText(release.claims.filter((c:{topic:string})=>c.topic===topic).length+' documented findings');
  await expect(coverage.getByRole('link',{name:'FDA refusals and trade coverage'}).locator('..')).toContainText(release.claims.filter((c:{grain:string})=>c.grain==='FDA refusal line').length+' FDA refusal lines');
  await expect(coverage).toContainText(release.tradeCoverage.refusalGroupsReplayed+' of '+release.tradeCoverage.refusalGroupsAttempted+' attempted FDA refusal archive groups');
  await expect(coverage.getByRole('link',{name:'Regulatory and customs source coverage'}).locator('..')).toContainText('Official source metadata and links only');
  const desktop=testInfo.outputPath('executive-coverage-desktop.png');
  await coverage.screenshot({path:desktop,animations:'disabled'});
  await testInfo.attach('Executive coverage at 1280px, unfiltered',{path:desktop,contentType:'image/png'});
});
