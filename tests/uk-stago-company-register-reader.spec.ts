import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(`${width}px UK register audit navigates offline with keyboard, preserving country and search on Back`,async({page,context})=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='127.0.0.1')return r.continue();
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
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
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
    expect(outbound).toEqual([]);
  });
}

test('UK reader never appears in France/Pakistan scopes, record routes, partners or downloads',async({page})=>{
  const reader=page.getByRole('region',{name:'United Kingdom company register evidence'});
  for(const [url,other] of [
    ['/organization?country=FR','French Sirene register evidence'],
    ['/organization?country=PK','Pakistan supporting source evidence'],
    ['/organization?country=GB&record=05335357',''],
    ['/partners?country=GB',''],['/evidence?q=05335357&country=GB',''],
  ]){
    await page.goto('/#'+url);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(reader).toHaveCount(0);
    if(other)await expect(page.getByRole('region',{name:other})).toBeVisible();
  }
  await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
  await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
});
