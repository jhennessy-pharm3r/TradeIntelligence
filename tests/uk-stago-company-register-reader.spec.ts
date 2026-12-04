import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(`${width}px UK register audit navigates offline with keyboard, preserving country and search on Back`,async({page,context},info)=>{
    const outbound:string[]=[],local:string[]=[],errors:string[]=[];
    page.on('pageerror',err=>errors.push(err.message));
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='127.0.0.1'){local.push(u.pathname);return r.continue();}
      outbound.push(u.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization?q=05335357');
    const reader=page.getByRole('region',{name:'United Kingdom company register evidence'});
    const entry=reader.getByRole('link',{name:'View United Kingdom register evidence'});
    const search=page.getByRole('search');
    const query=search.getByLabel('Search published evidence');
    const country=search.getByLabel('Evidence jurisdiction');
    await expect(entry).toHaveAttribute('href','#/organization?q=05335357&country=GB');
    await expect(reader.getByRole('article')).toHaveCount(0);
    const requestsBefore=local.length;
    await context.setOffline(true);
    await entry.focus();
    await page.keyboard.press('Enter');
    await expect(country).toHaveValue('GB');
    await expect(query).toHaveValue('05335357');
    const company=reader.getByRole('article',{name:'DIAGNOSTICA STAGO UK LTD'});
    const value=(label:string)=>company.getByText(label,{exact:true}).and(company.locator('dt')).locator('xpath=following-sibling::dd[1]');
    await expect(value('Company number')).toHaveText('05335357');
    await expect(value('Company type in overview')).toHaveText('Private limited Company');
    await expect(value('Incorporated on')).toContainText('2005-01-18');
    await expect(value('Incorporation filing row')).toContainText('NEWINC, 2005-01-18');
    await expect(value('Incorporation certificate')).toContainText('company number 5335357');
    await expect(value('Industry classification (SIC)')).toContainText('71200 · Technical testing and analysis');
    await expect(value('Industry classification (SIC)')).toContainText('not from the 2005 filing');
    const cert=company.locator('details').filter({hasText:'Audit Companies House incorporation certificate, page 1'});
    await cert.locator('summary').focus();
    await page.keyboard.press('Space');
    await expect(cert.locator('summary')).toBeFocused();
    await expect(cert.locator('code')).toHaveText('f7b67ef0ce0f212b3ee0d10e92a6e966b943f46982914044c3c30e460b2ab972');
    await expect(cert.getByRole('link',{name:'Open original Companies House incorporation certificate, page 1 (new tab)'})).toHaveAttribute('href',/\/company\/05335357\/filing-history\/NzMwNzE1NjFhZGlxemtjeA\/document\?format=pdf&download=0#page=1$/);
    const index=company.getByRole('region',{name:'Selected Companies House filing dates'});
    await expect(index).toHaveCount(1);
    await expect(index).toContainText('Both CS01 rows are listed.');
    await expect(index).toContainText('whether one entry corrected or superseded the other');
    await expect(index).toContainText('None establish ownership, operations, a physical site or trade.');
    const exact=[
      ['CS01 · index row 1','2026-08-28','2026-01-17','confirmation-statement'],
      ['CS01 · index row 7','2026-01-23','2026-01-18','confirmation-statement'],
      ['SH01 · index row 18','2022-01-25','2021-12-20','share-allotment'],
    ] as const;
    await expect(index.getByRole('heading',{level:5})).toHaveCount(3);
    for(const [name,filed,described,role] of exact){
      const row=index.getByRole('region',{name,exact:true});
      const field=(label:string)=>row.locator('dt').filter({hasText:label}).locator('+ dd');
      await expect(field('Filing date shown in the index').locator('time')).toHaveAttribute('datetime',filed);
      await expect(field('Date stated in the index description').locator('time')).toHaveAttribute('datetime',described);
      await expect(field('Date stated in the index description')).toContainText(role+' date reported by the index');
    }
    const audit=index.getByText('Audit the selected filing-index rows',{exact:true});
    await audit.press('Enter');
    await expect(audit).toBeFocused();
    await expect(index).toContainText('2026-12-04 UTC');
    await expect(index).toContainText('table#fhTable; 1-based data rows excluding headings');
    await expect(index).toContainText('733db1852cc85c83da31438026cbdf77558a636df9af6d76c648d070f81f89c2');
    await expect(index.getByRole('link')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await index.screenshot({path:info.outputPath('uk-stago-filing-dates-'+width+'.png')});
    await page.goBack();
    await expect(entry).toBeVisible();
    await expect(query).toHaveValue('05335357');
    await expect(country).toHaveValue('');
    await page.goForward();
    await expect(company).toBeVisible();
    await query.fill('2245451');
    await query.press('Enter');
    await expect(reader).toContainText('No selected UK register records match this search');
    await expect(company).toHaveCount(0);
    await query.fill('CS01');await query.press('Enter');
    await expect(index).toHaveCount(0);
    expect(local).toHaveLength(requestsBefore);
    expect(outbound).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('UK reader never appears in France/Pakistan scopes, record routes, partners or downloads',async({page})=>{
  const reader=page.getByRole('region',{name:'United Kingdom company register evidence'});
  for(const [url,other] of [
    ['/organization?country=FR','French Sirene register evidence'],
    ['/organization?country=PK','Pakistan supporting source evidence'],
    ['/organization?country=GB&record=05335357',''],
    ['/partners?country=GB',''],['/evidence?q=05335357&country=GB',''],
    ['/organization?q=04524238&country=US',''],['/organization?country=GB&record=04524238',''],
    ['/evidence?q=04524238&country=GB',''],
  ]){
    await page.goto('/#'+url);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(reader).toHaveCount(0);
    if(other)await expect(page.getByRole('region',{name:other})).toBeVisible();
  }
  await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
  await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
});

for(const width of [320,1440]){
  test(`${width}px historical UK exact drill, role dates and Back stay offline and separate`,async({page,context},info)=>{
    const outbound:string[]=[];
    const errors:string[]=[];
    page.on('pageerror',x=>errors.push(x.message));
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='127.0.0.1')return r.continue();
      outbound.push(u.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization?country=GB');
    const reader=page.getByRole('region',{name:'United Kingdom company register evidence'});
    const opener=reader.getByRole('link',{name:'View historical TCOAG UK register evidence (04524238)'});
    const old=reader.getByRole('article',{name:'TCOAG UK LIMITED',exact:true});
    const peer=reader.getByRole('article',{name:'DIAGNOSTICA STAGO UK LTD',exact:true});
    await expect(peer).toBeVisible();
    const filingIndex=reader.getByRole('region',{name:'Selected Companies House filing dates'});
    await expect(filingIndex).toHaveCount(1);
    await context.setOffline(true);
    await opener.press('Enter');
    await expect(page).toHaveURL(/organization\?q=04524238&country=GB$/);
    await expect(old.getByRole('heading',{name:'TCOAG UK LIMITED',exact:true})).toBeFocused();
    await expect(peer).toHaveCount(0);
    await expect(filingIndex).toHaveCount(0);
    const value=(label:string)=>old.getByText(label,{exact:true}).and(old.locator('dt')).locator('xpath=following-sibling::dd[1]');
    await expect(value('Company number')).toHaveText('04524238');
    const captured=value('Companies House status at capture');
    await expect(captured).toHaveText('Dissolved · captured 2026-12-03 UTC');
    await expect(captured.locator('time')).toHaveAttribute('datetime','2026-12-03');
    await expect(old.locator('time[datetime="2026-12-03"]')).toHaveCount(1);
    for(const label of ['Name-change notice filed','Dissolved / final notice indexed','Closing announcement',
      'Effective date reported for the product-line divestiture','Separate annual-report tax-accounting transfer'])
      await expect(value(label)).not.toContainText('2026-12-03');
    await expect(value('Name-change resolution (index description)')).toHaveText('2010-05-04');
    await expect(value('Name-change notice filed')).toHaveText('2010-06-09');
    await expect(value('Dissolved / final notice indexed')).toHaveText('2013-12-24');
    await expect(value('Closing announcement')).toContainText('2010-05-05');
    await expect(value('Effective date reported for the product-line divestiture')).toContainText('2010-04-30');
    await expect(value('Separate annual-report tax-accounting transfer')).toContainText('Not the exact legal closing date');
    await expect(old.getByRole('link',{name:/July 29 results/})).toHaveAttribute('href',/000095012310070156\/c03995e6vk.htm$/);
    await expect(old.locator('a[href$=".pdf"],a[href*="exv10wc"],a[href*="/officers/"]')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await old.screenshot({path:info.outputPath('tcoag-uk-'+width+'.png')});
    await page.goBack();
    await expect(opener).toBeFocused();
    await expect(peer).toBeVisible();
    await page.goForward();
    await expect(old).toBeVisible();
    const q=page.getByRole('search').getByLabel('Search published evidence');
    await q.fill('05335357');await q.press('Enter');
    await expect(peer).toBeVisible();
    await expect(old).toHaveCount(0);
    await expect(filingIndex).toHaveCount(1);
    await expect(peer.getByText('Companies House status at capture',{exact:true})).toHaveCount(0);
    for(const wrong of ['4524238','0452423','TCOAG','2010-04-30']){
      await q.fill(wrong);await q.press('Enter');
      await expect(reader).toContainText('No selected UK register records match this search');
    }
    expect(outbound).toEqual([]);
    expect(errors).toEqual([]);
  });
}
