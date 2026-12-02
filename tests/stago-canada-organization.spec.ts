import {expect,test} from '@playwright/test';

const heading='Canada company history';
for(const width of [1440,320]){
  test(`${width}px Canada company statements and audit are dated distinctly and work offline by keyboard`,async({page,context})=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='127.0.0.1')return r.continue();
      outbound.push(u.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization?q=stago+canada');
    const reader=page.getByRole('region',{name:heading});
    const entry=reader.getByRole('link',{name:'View Canada company history'});
    const search=page.getByRole('search');
    const query=search.getByLabel('Search published evidence');
    const country=search.getByLabel('Evidence jurisdiction');
    await expect(entry).toHaveAttribute('href','#/organization?q=stago+canada&country=CA');
    await expect(reader.getByRole('article')).toHaveCount(0);
    await context.setOffline(true);
    await entry.focus();
    await page.keyboard.press('Enter');
    await expect(country).toHaveValue('CA');
    await expect(query).toHaveValue('stago canada');
    await expect(reader.getByRole('article')).toHaveCount(3);
    const establishment=reader.getByRole('article',{name:'Reported establishment'});
    const affiliate=reader.getByRole('article',{name:'Dated affiliate statement'});
    const profile=reader.getByRole('article',{name:'Undated subsidiary profile'});
    await expect(establishment.locator('time')).toHaveAttribute('datetime','2008');
    await expect(establishment).toContainText('The source provides a year only.');
    await expect(affiliate.locator('time')).toHaveText('2016-07-04');
    await expect(affiliate).toContainText('Stago Canada, Ltd./Ltée.');
    await expect(profile.locator('time')).toHaveText('2026-12-02');
    await expect(profile).toContainText('retrieval is not an ownership date');
    await expect(reader).toContainText('not independent legal records');
    await expect(reader).toContainText('do not show a change from affiliate to subsidiary');
    for(const [article,digest] of [[establishment,'4e50944d'],[affiliate,'8a4cadff'],[profile,'6be64c34']] as const){
      const summary=article.locator('summary');
      await summary.focus();
      await page.keyboard.press('Space');
      await expect(summary).toBeFocused();
      await expect(article.locator('code')).toHaveText(new RegExp('^'+digest+'[0-9a-f]{56}$'));
      await expect(article.getByRole('link',{name:'Open Stago original (new tab)'})).toHaveAttribute('target','_blank');
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await query.fill('2016-07-04');
    await query.press('Enter');
    await expect(reader.getByRole('article')).toHaveCount(1);
    await expect(affiliate).toBeVisible();
    await query.fill('97027');
    await query.press('Enter');
    await expect(reader.getByRole('article')).toHaveCount(0);
    await expect(reader).toContainText('No selected Canada company statements match this search');
    await page.goBack();
    await expect(country).toHaveValue('CA');
    await expect(query).toHaveValue('2016-07-04');
    await expect(affiliate).toBeVisible();
    await page.goBack();
    await expect(reader.getByRole('article')).toHaveCount(3);
    await page.goBack();
    await expect(entry).toBeVisible();
    await expect(query).toHaveValue('stago canada');
    await expect(country).toHaveValue('');
    await page.goForward();
    await expect(reader.getByRole('article')).toHaveCount(3);
    await expect(reader.getByRole('link',{name:'Return to all evidence jurisdictions'})).toHaveAttribute('href','#/organization?q=stago+canada');
    expect(outbound).toEqual([]);
  });
}

test('Canada records stay scoped to Organization and do not replace MDALL, other jurisdictions, or export',async({page})=>{
  await page.goto('/#/organization?country=CA');
  const reader=page.getByRole('region',{name:heading});
  await expect(reader.getByRole('article')).toHaveCount(3);
  await expect(page.getByText(/MDALL internal device ID/)).toHaveCount(0);
  for(const [route,other] of [
    ['/organization?country=FR','French Sirene register evidence'],
    ['/organization?country=GB','United Kingdom company register evidence'],
    ['/organization?country=PK','Pakistan supporting source evidence'],
    ['/organization?country=CA&record=org-hemosonics',''],
    ['/products?country=CA','Canada supporting equipment evidence'],
    ['/partners?country=CA',''],['/trade?country=CA',''],['/overview?country=CA',''],
    ['/evidence?q=2016-07-04&country=CA',''],
  ]){
    await page.goto('/#'+route);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records|Executive brief/}).first()).toBeVisible();
    await expect(reader).toHaveCount(0);
    if(other)await expect(page.getByRole('region',{name:other})).toBeVisible();
  }
  await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
  await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
});
