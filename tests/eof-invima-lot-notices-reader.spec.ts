import {expect,test} from '@playwright/test';

test('regulatory notice roles, dates and lot stay separate with keyboard scope and offline Back at 320px',async({page,context},testInfo)=>{
  const external:string[]=[],local:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1'){local.push(u.pathname);return r.continue();}
    external.push(u.href);return r.abort();
  });
  await page.setViewportSize({width:320,height:880});
  await page.goto('/#/regulation?q=272955');
  const panel=page.getByRole('region',{name:'Public regulatory notices'});
  const g=panel.getByRole('article',{name:'Greece · EOF recall decision 89087'});
  const c=panel.getByRole('article',{name:'Colombia · INVIMA health alert 254-2026'});
  const scope=panel.getByRole('navigation',{name:'Supporting notice jurisdiction'});
  const search=page.getByRole('search').getByLabel('Search published evidence');
  const jurisdiction=page.getByRole('search').getByLabel('Evidence jurisdiction');
  await expect(panel).toContainText('Same printed lot: 272955');
  await expect(panel).toContainText('does not establish a single event');
  await expect(panel).toContainText('separate from published finding totals and downloads');
  await expect(g).toContainText('Decision date2026-07-17');
  await expect(g).toContainText('Website posting date2026-07-20');
  await expect(g).toContainText('Kits STA- C.K. Prest');
  await expect(g).toContainText('as named in the decision for distribution on the Greek market');
  await expect(g).toContainText('MAGIRAS DIAGNOSTICS S.A.');
  await expect(g).toContainText('Not shown in the checked decision');
  await expect(g).not.toContainText('00597');
  await expect(c).toContainText('PDF issue date2026-08-20');
  await expect(c).toContainText('Website publication date2026-08-20');
  await expect(c).toContainText('STA® - C.K. PREST® 5');
  await expect(c).toContainText('00597 · printed on the Colombian alert only');
  await expect(c).toContainText('ANNAR DIAGNOSTICA IMPORT S.A.S');
  await expect(c).toContainText('DISTRIQUIMICOS ALDIR S.A.S');
  await expect(c).toContainText('The importers indicated the affected product had not been marketed in Colombia. This is not independent evidence of whether it was marketed.');
  await expect(c).toContainText('PDF pages 1–2');
  await testInfo.attach('regulatory-notices-at-320px',{body:await panel.screenshot(),contentType:'image/png'});
  await g.getByText('Audit EOF sources').press('Enter');
  await c.getByText('Audit INVIMA sources').click();
  await expect(g.getByRole('link',{name:'Open the EOF decision PDF (new tab)'})).toHaveAttribute('href',/89087\.pdf#page=1$/);
  await expect(c.getByRole('link',{name:'Open the INVIMA alert PDF (new tab)'})).toHaveAttribute('href','https://www.invima.gov.co/alertas-sanitarias/9999/pdf#page=1');
  await expect(c).toContainText('aa9baf96f47e5617405554b3ae8f76ed684e80e60e1635a244413d2136d36b70');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  const bundle=local.find(x=>x.startsWith('/assets/')&&x.endsWith('.js'));
  expect(bundle).toBeTruthy();
  const js=await (await page.request.get(bundle!)).text();
  expect(js).not.toMatch(/additionalExactCaptures|normalizedBody|postingTimestampAsShown|796e4ff68420d2a5409acbb0aba30e4008da454759bf9b1d1869037b9dbadac0|af57ca6fc2e4ccf1fd719e6b9ff586a8026b99f116de27e4593d827fe0031c4f/);

  await context.setOffline(true);
  const greekLink=scope.getByRole('link',{name:'Greece',exact:true});
  await greekLink.focus();
  await greekLink.press('Enter');
  await expect(page).toHaveURL(/#\/regulation\?q=272955&country=GR$/);
  await expect(greekLink).toBeFocused();
  await expect(greekLink).toHaveAttribute('aria-current','page');
  await expect(jurisdiction).toHaveValue('GR');
  await expect(g).toBeVisible();
  await expect(c).toHaveCount(0);
  await expect(panel).not.toContainText('Same printed lot');
  await page.goBack();
  await expect(page).toHaveURL(/#\/regulation\?q=272955$/);
  await expect(search).toHaveValue('272955');
  await expect(jurisdiction).toHaveValue('');
  await expect(c).toBeVisible();
  await scope.getByRole('link',{name:'Colombia',exact:true}).click();
  await expect(page).toHaveURL(/#\/regulation\?q=272955&country=CO$/);
  await expect(g).toHaveCount(0);
  await expect(c).toBeVisible();
  await search.fill('00597');
  await search.press('Enter');
  await expect(page).toHaveURL(/#\/regulation\?q=00597&country=CO$/);
  await expect(c).toBeVisible();
  await greekLink.click();
  await expect(panel).toContainText('No reviewed notices match this search and jurisdiction.');
  await expect(c).toHaveCount(0);
  expect(external).toEqual([]);
  expect(local.some(x=>/runtime\.json|\/lanes\/|\.pdf$/.test(x))).toBeFalsy();
});

test('support stays off canonical records, exports, unrelated jurisdictions and partner views',async({page})=>{
  const panel=page.getByRole('region',{name:'Public regulatory notices'});
  for(const route of ['regulation?country=US','regulation?q=272955&record=eof-89087','organization?q=272955',
    'products?q=272955','trade?q=272955','partners?q=272955','evidence?q=272955']){
    await page.goto('/#/'+route);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(panel).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
});
