import {expect,test} from '@playwright/test';

const heading='Spain historical registered-office evidence';

for(const width of [1440,320]){
  test(`${width}px Barcelona correction retains both date grains, exact keys and history offline`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='127.0.0.1')return r.continue();
      outbound.push(u.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization?q=H+B+414823');
    const region=page.getByRole('region',{name:heading});
    const entry=region.getByRole('link',{name:'View Spain registered-office evidence'});
    await expect(entry).toHaveAttribute('href','#/organization?q=H+B+414823&country=ES');
    await expect(region.getByRole('article')).toHaveCount(0);
    await context.setOffline(true);
    await entry.press('Enter');
    await expect(page).toHaveURL(/#\/organization\?q=H\+B\+414823&country=ES$/);
    const article=region.getByRole('article',{name:'DIAGNOSTICA STAGO SL.'});
    await expect(article).toBeVisible();
    await expect(region.getByRole('article')).toHaveCount(1);
    await expect(article).toContainText("EDIFICIO TORRE INBISA DE LA PLAZA EUROPA, 9-11, L'HOSPITALET DE LLOBREGAT");
    await expect(article).toContainText('Notice 4990 explicitly corrects notice 451417 (I/A 10)');
    await expect(article).toContainText('not dates of legal effect');
    await expect(article).toContainText('does not establish a current address, a physical or operating site');
    await expect(article).toContainText('Adapted facts, not an official gazette reproduction');
    const attribution=article.getByRole('link',{name:'Basado en datos de la Agencia Estatal Boletín Oficial del Estado'});
    await expect(attribution).toHaveAttribute('href','https://www.boe.es');
    await expect(attribution).toHaveAttribute('target','_blank');
    for(const [notice,title,dates,locator,sha,href] of [
      ['451417','Original registered-office notice',['2011-10-31','2011-11-15'],'issue 216, printed page 64296, PDF page 12, I/A 10',
       '8a279204','https://www.boe.es/borme/dias/2011/11/15/pdfs/BORME-A-2011-216-08.pdf#page=12'],
      ['4990','Correction notice',['2011-12-22','2012-01-04'],'issue 3, printed page 542, PDF page 2, I/A 12',
       '0e7a4cb6','https://www.boe.es/borme/dias/2012/01/04/pdfs/BORME-A-2012-3-08.pdf#page=2'],
    ] as const){
      const card=article.getByRole('region',{name:title+' '+notice});
      await expect(card.locator('time:visible')).toHaveText([...dates]);
      await expect(card).toContainText(locator);
      await expect(card.locator('dt').nth(0)).toHaveText('Recorded date as filed');
      await expect(card.locator('dt').nth(1)).toHaveText('Gazette publication');
      const audit=card.locator('summary');
      await audit.press('Space');
      await expect(audit).toBeFocused();
      await expect(card.locator('code')).toHaveText(new RegExp('^'+sha+'[0-9a-f]{56}$'));
      await expect(card.getByRole('link',{name:/Open official gazette notice/})).toHaveAttribute('href',href);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await article.screenshot({path:info.outputPath(`spain-borme-${width}.png`)});
    const search=page.getByRole('search');
    const query=search.getByLabel('Search published evidence');
    await query.fill('4990');
    await query.press('Enter');
    await expect(page).toHaveURL(/#\/organization\?q=4990&country=ES$/);
    await expect(region.getByRole('article')).toHaveCount(1);
    await query.fill('Diagnostica Stago S.L.U.');
    await query.press('Enter');
    await expect(page).toHaveURL(/#\/organization\?q=Diagnostica\+Stago\+S.L.U.&country=ES$/);
    await expect(region.getByRole('article')).toHaveCount(0);
    await expect(region).toContainText('does not establish that other records are absent');
    await page.goBack();
    await expect(page).toHaveURL(/#\/organization\?q=4990&country=ES$/);
    await expect(query).toHaveValue('4990');
    await expect(article).toBeVisible();
    await page.goBack();
    await expect(query).toHaveValue('H B 414823');
    await expect(article).toBeVisible();
    await page.goBack();
    await expect(entry).toBeVisible();
    await page.goForward();
    await expect(search.getByLabel('Evidence jurisdiction')).toHaveValue('ES');
    await expect(article).toBeVisible();
    expect(outbound).toEqual([]);
  });
}

test('Spain correction is excluded from other routes/exports and prior Organization readers still render',async({page})=>{
  const region=page.getByRole('region',{name:heading});
  for(const [path,other] of [
    ['/organization?country=ES','Spain historical registered-office evidence'],
    ['/organization?country=FR','French Sirene register evidence'],
    ['/organization?country=GB','United Kingdom company register evidence'],
    ['/organization?country=CA','Canada company history'],
    ['/organization?country=PK','Pakistan supporting source evidence'],
    ['/organization?country=ES&record=org-hemosonics',''],
    ['/products?country=ES',''],['/partners?country=ES',''],['/trade?country=ES',''],
    ['/overview?country=ES',''],['/evidence?q=H+B+414823&country=ES',''],
  ]){
    await page.goto('/#'+path);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records|Executive brief/}).first()).toBeVisible();
    if(other)await expect(page.getByRole('region',{name:other})).toBeVisible();
    if(!other.startsWith('Spain'))await expect(region).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
});
