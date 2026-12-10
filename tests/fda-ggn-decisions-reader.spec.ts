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
    const reader=page.getByRole('region',{name:'Selected historical FDA 510(k) decisions'});
    const entry=page.getByRole('region',{name:'Historical U.S. FDA decisions',exact:true}).getByRole('link',{name:'View U.S. FDA decision evidence',exact:true});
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
    const archive=reader.getByRole('region',{name:'Shared FDA archive'});
    const sharedAudit=archive.locator('summary');
    await sharedAudit.focus();
    await page.keyboard.press('Space');
    const archiveValue=(label:string)=>archive.getByText(label,{exact:true}).and(archive.locator('dt')).locator('xpath=following-sibling::dd[1]');
    const audit=article.locator('summary');
    await audit.focus();
    await page.keyboard.press('Space');
    await expect(audit).toBeFocused();
    await expect(value('Archive locator')).toContainText('Logical record 3563');
    await expect(archiveValue('Archive member date')).toContainText('2026-11-30');
    await expect(archiveValue('Original bytes captured')).toHaveText('2026-12-02');
    await expect(archiveValue('FDA archive SHA-256')).toHaveText('3c2819d5eb34fab0ac349e9816e4dcbc6f1a4b2533aae5d30c484bf358749db7');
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
    await query.fill('K212183');
    await query.press('Enter');
    await expect(reader).toContainText('No selected FDA 510(k) decisions match this search');
    await expect(reader.getByRole('article')).toHaveCount(0);
    await query.fill('GIR');
    await query.press('Enter');
    const raw=reader.getByRole('region',{name:'FDA archive with exact decision links'});
    await expect(reader.getByRole('status')).toHaveText('3 selected decisions in view');
    await expect(page).toHaveURL(/#\/products\?q=GIR&country=US$/);
    await expect(query).toHaveValue('GIR');
    await expect(raw.getByRole('article')).toHaveCount(3);
    await expect(raw).toContainText('Each now links to the FDA’s individual decision page');
    await expect(raw.locator('a[href*="cfpmn/pmn.cfm"]')).toHaveCount(3);
    await expect(reader.getByRole('region',{name:'Shared FDA archive'})).toHaveCount(1);
    await query.fill('K132076');
    await query.press('Enter');
    await expect(page).toHaveURL(/#\/products\?q=K132076&country=US$/);
    await expect(query).toHaveValue('K132076');
    const other=raw.getByRole('article',{name:'K132076',exact:true});
    await expect(other).toContainText('2014-01-10');
    await expect(other).toContainText('Special');
    await expect(other).toContainText('Logical record 43892');
    const proof=other.getByText('Audit original FDA page for K132076',{exact:true});
    await proof.focus();await proof.press('Enter');
    await expect(other.getByRole('link',{name:'Open exact FDA record for K132076 (new tab)'})).toHaveAttribute('href','https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K132076');
    await page.goBack();
    await expect(page).toHaveURL(/#\/products\?q=GIR&country=US$/);
    await expect(country).toHaveValue('US');
    await expect(query).toHaveValue('GIR');
    await expect(raw.getByRole('article')).toHaveCount(3);
    expect(outbound).toEqual([]);

  });
}

test('Historical decisions stay out of other countries, exact canonical details, and exports',async({page})=>{
  const reader=page.getByRole('region',{name:'Selected historical FDA 510(k) decisions'});
  for(const url of ['/products?country=CA','/products?country=VN','/products?country=US&record=fda-decision-jpa-k212183',
    '/products?country=US&record=k010324','/partners?country=US','/evidence?q=K132076&country=US']){
    await page.goto('/#'+url);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(reader).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
  await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
});


test('one bounded historical list counts exact records, not copies; FDA original decision links cover all 26 without cloning records',async({page})=>{
  await page.goto('/#/products?country=US');
  const panel=page.getByRole('region',{name:'Selected historical FDA 510(k) decisions'});
  await expect(panel.getByRole('status')).toHaveText('26 selected decisions in view');
  await expect(panel.getByRole('region',{name:'FDA archive with exact decision links'}).getByRole('article')).toHaveCount(23);
  await expect(panel.getByRole('region',{name:'FDA archive and individual FDA pages'}).getByRole('article')).toHaveCount(3);
  await expect(panel.getByText('Audit the shared FDA archive',{exact:true})).toHaveCount(1);
  await expect(panel.locator('a[href*="cfpmn/pmn.cfm"]')).toHaveCount(26);
  await expect(panel.getByText('DEN180017')).toHaveCount(0);
  const query=page.getByLabel('Search published evidence');
  await query.fill('K260214');
  await query.press('Enter');
  await expect(panel.getByRole('article',{name:'K260214',exact:true})).toBeVisible();
  await expect(page.getByRole('region',{name:'FDA review: named analyzer'})).toHaveCount(0);
  await expect(page.getByRole('region',{name:'Findings you can verify'})).toContainText('0 records in view');
  await expect(panel.locator('a[href*="cfpmn/pmn.cfm"]')).toHaveCount(1);
});
