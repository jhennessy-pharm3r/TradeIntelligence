import {expect,test} from '@playwright/test';

const title='Organization and facility discovery roster';
const legal='STAGO INDIA PRIVATE LIMITED';
const lei='335800EGSHHKVNY7G995';
const cin='U33110DL2013FTC247473';
const routeId='in-gleif:lei:'+lei.toLowerCase();
const routeKey=encodeURIComponent(routeId);
for(const width of [320,1440]){
  test(`${width}px India dossier is discoverable, keyboard-operable and offline on Organization`,async({page,context})=>{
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
    const summary=roster.getByText('Review roster evidence and gaps',{exact:true});
    await expect(summary).toBeVisible();
    await context.setOffline(true);
    await summary.press('Enter');
    const list=roster.getByRole('list',{name:'Roster candidates in view'});
    await expect(list.getByRole('listitem')).toHaveCount(41);
    await list.getByRole('link',{name:'STAGO-031',exact:true}).press('Enter');
    const discovery=roster.getByRole('article',{name:/STAGO-031/});
    await expect(discovery).toContainText('Not admitted');
    await expect(discovery).toContainText('disposition above is from the frozen roster review');
    await expect(discovery).toContainText('discovery location is not verified');
    const open=discovery.getByRole('link',{name:'Open exact GLEIF dossier '+lei});
    await expect(open).toHaveAttribute('href','#/organization?q='+routeKey);
    await open.press('Enter');
    const detail=roster.getByRole('article',{name:'Reviewed registry dossier'});
    await expect(detail.getByRole('heading',{level:3})).toBeFocused();
    await expect(detail.getByRole('heading',{name:legal})).toHaveCount(1);
    for(const literal of [lei,cin,'RA000394','2013-01-17T18:30:00Z','2025-07-15T09:53:42Z','2026-05-27T06:47:37Z',
      '2026-12-04','Level 1 record','CC0 1.0','not a direct Indian company-register extract','does not establish affiliation']){
      await expect(detail).toContainText(literal);
    }
    await expect(detail).not.toContainText(/NEW DELHI|postcode|postal address/);
    const source=detail.getByText('Source audit for GLEIF '+lei,{exact:true});
    await source.press('Space');
    await expect(detail.getByRole('link',{name:'Read GLEIF data terms (new tab)'})).toHaveAttribute('href',/lei-data-terms-of-use\/$/);
    await expect(detail.getByRole('link',{name:'Open CC0 1.0 dedication (new tab)'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.goBack();
    await expect(open).toBeVisible();
    await page.goBack();
    await expect(list.getByRole('listitem')).toHaveCount(41);
    await list.getByRole('link',{name:'STAGO-037',exact:true}).press('Enter');
    await expect(roster.getByRole('link',{name:'Open exact Zefix dossier 1030571'})).toBeVisible();
    expect(outbound).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('India exact identifiers remain local; near matches and wrong jurisdictions cannot export a record',async({page})=>{
  await page.goto('/#/organization');
  const roster=page.getByRole('region',{name:title});
  const search=page.getByRole('search').getByLabel('Search published evidence');
  await search.fill('CIN '+cin);
  await search.press('Enter');
  await expect(roster.getByRole('heading',{name:legal})).toBeVisible();
  await expect(search).toBeFocused();
  for(const q of [lei.slice(0,-1), 'LEI '+cin, 'STAGO INDIA PRIVATE LIMITED']){
    await search.fill(q);
    await search.press('Enter');
    await expect(roster.getByRole('heading',{name:legal})).toHaveCount(0);
  }
  await page.goto('/#/organization?q='+routeKey+'&country=US');
  await expect(roster.getByRole('link',{name:/all evidence jurisdictions/})).toHaveAttribute('href','#/organization?q='+routeKey);
  await expect(roster.getByRole('article')).toHaveCount(0);
  for(const route of ['products','trade','partners','atlas','evidence']){
    await page.goto('/#/'+route+'?q='+lei);
    await expect(roster).toHaveCount(0);
    await expect(page.getByRole('heading',{name:legal})).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
});
