import {expect,test} from '@playwright/test';

const title='Organization and facility discovery roster';
for(const width of [1440,320]){
  test(`${width}px Organization registry follow-up, exact dossiers and Back are available offline`,async({page,context})=>{
    const outbound:string[]=[];
    const errors:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    await context.route('**/*',request=>{
      const url=new URL(request.request().url());
      if(url.hostname==='127.0.0.1')return request.continue();
      outbound.push(url.href);return request.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization');
    const roster=page.getByRole('region',{name:title});
    const shown=roster.getByRole('list',{name:'Roster candidates in view'});
    await expect(roster).toBeVisible();
    await context.setOffline(true);
    await roster.getByText('Review roster evidence and gaps',{exact:true}).press('Enter');
    await expect(shown.getByRole('listitem')).toHaveCount(41);
    await shown.getByRole('link',{name:'STAGO-026',exact:true}).press('Enter');
    const br=roster.getByRole('article',{name:/STAGO-026/});
    await expect(br).toContainText('disposition above is from the frozen roster review');
    await expect(br).toContainText('issue 27, printed page 53');
    await expect(br).toContainText('issue 75, printed page 54');
    await expect(br).toContainText('2021-02-09');
    await expect(br).toContainText('2023-04-18');
    await expect(br).toContainText('2023-04-20');
    const open=br.getByRole('link',{name:'Open exact CNPJ 22.260.124/0002-20'});
    await expect(open).toHaveAttribute('href','#/organization?q=br-dodf%3Acnpj%3A22260124000220');
    await open.press('Enter');
    const detail=roster.getByRole('article',{name:'Reviewed registry dossier'});
    await expect(detail.getByRole('heading',{level:3})).toBeFocused();
    await expect(detail).toContainText('22.260.124/0002-20');
    await expect(detail).not.toContainText('2023-04-18');
    await expect(detail).not.toContainText('22.260.124/0001-49');
    await detail.getByText('Source audit for CNPJ 22.260.124/0002-20',{exact:true}).press('Space');
    await expect(detail.getByRole('link',{name:'Open official gazette (new tab)'})).toHaveAttribute('href',/df1ce3b8-63d8-3939-aa40-37313ea689c2$/);
    await page.goBack();
    await expect(br.getByRole('link',{name:'Open exact CNPJ 22.260.124/0001-49'})).toBeVisible();
    await page.goBack();
    await expect(shown.getByRole('listitem')).toHaveCount(41);
    await shown.getByRole('link',{name:'STAGO-037',exact:true}).press('Enter');
    const ch=roster.getByRole('article',{name:/STAGO-037/});
    await expect(ch).toContainText('Opfikon');
    await expect(ch).toContainText('Glattbrugg 8152');
    await expect(ch).toContainText('not evidence of occupancy');
    await expect(ch).not.toContainText('Sägereistrasse');
    const search=page.getByRole('search').getByLabel('Search published evidence');
    await search.fill('UID CHE-220.463.002');
    await search.press('Enter');
    await expect(detail).toContainText('Stago CH SA');
    await expect(detail).toContainText('1030571');
    await expect(detail).toContainText('CHE220463002');
    await expect(detail).toContainText('CH66022310119');
    await expect(detail).toContainText('Not established by these records.');
    await expect(search).toBeFocused();
    await detail.getByText('Source audit for Zefix 1030571',{exact:true}).press('Enter');
    await expect(detail.getByRole('link',{name:'Open source-credit terms (new tab)'})).toHaveAttribute('href',/Provide-the-Source$/);
    await expect(detail.getByRole('link',{name:'Open federal dataset metadata (new tab)'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.goBack();
    await expect(ch.getByRole('link',{name:'Open exact Zefix dossier 1030571'})).toBeVisible();
    await page.goBack();
    await shown.getByRole('link',{name:'STAGO-024',exact:true}).press('Enter');
    const au=roster.getByRole('article',{name:/STAGO-024/});
    await expect(au).toContainText('Applicable display rights');
    await expect(au.getByRole('link',{name:/Open exact/})).toHaveCount(0);
    expect(outbound).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('exact Organization dossier is local to Organization and absent from canonical exports',async({page})=>{
  await page.goto('/#/organization?q=ch-zefix%3Aehraid%3A1030571&country=CH');
  const roster=page.getByRole('region',{name:title});
  await expect(roster.getByRole('link',{name:/all evidence jurisdictions/})).toHaveAttribute('href','#/organization?q=ch-zefix%3Aehraid%3A1030571');
  await expect(roster.getByRole('article')).toHaveCount(0);
  for(const route of ['products','trade','partners','evidence']){
    await page.goto('/#/'+route+'?q=CHE220463002');
    await expect(roster).toHaveCount(0);
    await expect(page.getByRole('heading',{name:'Stago CH SA'})).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
});
