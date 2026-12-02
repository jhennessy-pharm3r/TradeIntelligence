import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(`${width}px GGN decision evidence and audit operate offline with keyboard and preserve filter context`,async({page,context})=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='127.0.0.1')return r.continue();
      outbound.push(u.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/products?q=2001-04-09');
    const reader=page.getByRole('region',{name:'Selected historical FDA GGN decisions'});
    const entry=reader.getByRole('link',{name:'View U.S. FDA GGN decisions'});
    const query=page.getByLabel('Search published evidence');
    const country=page.getByLabel('Evidence jurisdiction');
    await expect(entry).toHaveAttribute('href','#/products?q=2001-04-09&country=US');
    await expect(reader.getByRole('article')).toHaveCount(0);
    await context.setOffline(true);
    await entry.focus();
    await page.keyboard.press('Enter');
    await expect(query).toHaveValue('2001-04-09');
    await expect(country).toHaveValue('US');
    await expect(reader.getByRole('article')).toHaveCount(2);
    await expect(reader).toContainText('two forms of the same decisions from one publisher');
    const article=reader.getByRole('article',{name:'K010324',exact:true});
    const value=(label:string)=>article.getByText(label,{exact:true}).and(article.locator('dt')).locator('xpath=following-sibling::dd[1]');
    await expect(value('Applicant as filed')).toHaveText('Diagnostica Stago, Inc.');
    await expect(value('Decision date')).toHaveText('2001-04-09');
    await expect(value('FDA decision')).toHaveText('Substantially Equivalent (SESE)');
    await expect(value('FDA product code')).toHaveText('GGN');
    await expect(value('Submission type')).toHaveText('Traditional');
    const audit=article.locator('summary');
    await audit.focus();
    await page.keyboard.press('Space');
    await expect(audit).toBeFocused();
    await expect(value('Archive locator')).toContainText('logical record 3563');
    await expect(value('Archive member date')).toContainText('2026-11-30');
    await expect(value('Original bytes captured')).toHaveText('2026-12-02');
    await expect(value('FDA archive SHA-256')).toHaveText('3c2819d5eb34fab0ac349e9816e4dcbc6f1a4b2533aae5d30c484bf358749db7');
    await expect(value('Individual FDA page SHA-256')).toHaveText('736d74fe3757738cf3202954261b411856f2dfecb8f9dac29edf68cfbb3fe3aa');
    await expect(article.getByRole('link',{name:'Open exact FDA record for K010324 (new tab)'}))
      .toHaveAttribute('href','https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K010324');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.goBack();
    await expect(entry).toBeVisible();
    await expect(query).toHaveValue('2001-04-09');
    await expect(country).toHaveValue('');
    await page.goForward();
    await expect(reader.getByRole('article')).toHaveCount(2);
    await query.fill('K120014');
    await query.press('Enter');
    await expect(reader.getByRole('article')).toHaveCount(1);
    await expect(reader.getByRole('article',{name:'K120014'})).toContainText('2013-03-14');
    await query.fill('K260214');
    await query.press('Enter');
    await expect(reader).toContainText('No selected FDA GGN decisions match this search');
    await expect(reader.getByRole('article')).toHaveCount(0);
    expect(outbound).toEqual([]);
  });
}

test('GGN evidence stays out of other countries, exact canonical details, and exports',async({page})=>{
  const reader=page.getByRole('region',{name:'Selected historical FDA GGN decisions'});
  for(const url of ['/products?country=CA','/products?country=VN','/products?country=US&record=fda-decision-jpa-k212183',
    '/products?country=US&record=k010324','/partners?country=US','/evidence?q=K010324&country=US']){
    await page.goto('/#'+url);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(reader).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
  await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
});
