import {expect,test} from '@playwright/test';

test('French registry receipts are exact, keyboard-readable at 320px, and require no outbound request',async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1')return r.continue();
    outbound.push(u.href);return r.abort();
  });
  await page.setViewportSize({width:320,height:850});
  await page.goto('/#/organization?q=Gennevilliers');
  const reader=page.getByRole('region',{name:'French Sirene register evidence'});
  const entry=reader.getByRole('link',{name:'View French Sirene evidence'});
  await expect(entry).toHaveAttribute('href','#/organization?q=Gennevilliers&country=FR');
  await expect(reader.getByRole('article')).toHaveCount(0);
  await entry.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/organization\?q=Gennevilliers&country=FR$/);
  const search=page.getByRole('search');
  await expect(search.getByLabel('Evidence jurisdiction')).toHaveValue('FR');
  const rows=reader.getByRole('region',{name:'Selected establishment entries'});
  await expect(rows.getByRole('article')).toHaveCount(7);
  const unit=reader.getByRole('article',{name:'Common legal unit: SIREN 305151409'});
  await expect(unit).toContainText('SAS (registry code 5710)');
  const first=rows.getByRole('article',{name:'SIRET 30515140900094'});
  const second=rows.getByRole('article',{name:'SIRET 30515140900128'});
  await expect(first).toContainText('GENNEVILLIERS');
  await expect(first).toContainText('2006-01-01');
  await expect(first).toContainText('21.20Z');
  await expect(first).toContainText('21.20Y');
  await expect(second).toContainText('Secondary establishment');
  await expect(second).toContainText('2012-05-01');
  await expect(second).toContainText('82.19Z');
  await expect(second).toContainText('82.10Y');
  await expect(rows).not.toContainText('TAVERNY');
  await expect(reader).toContainText('2027-01-01');
  await expect(reader).toContainText('underlying Sirene dataset');
  await expect(reader).toContainText('their HTML was not captured or hashed');
  const foldout=second.getByText('Audit source for 30515140900128',{exact:true});
  await foldout.focus();
  await page.keyboard.press('Space');
  await expect(foldout).toBeFocused();
  await expect(second.locator('code').nth(0)).toHaveText('results[siren=305151409].matching_etablissements[siret=30515140900128]');
  await expect(second.locator('code').nth(1)).toHaveText('14add624f0d10ebf06f6d3e02cb8984a77bdec58dfde0be627b9a8ba48e8ab76');
  await expect(second.getByRole('link',{name:'Open indexed Annuaire locator (new tab)'}))
    .toHaveAttribute('href','https://annuaire-entreprises.data.gouv.fr/etablissement/30515140900128');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goBack();
  await expect(page).toHaveURL(/#\/organization\?q=Gennevilliers$/);
  await expect(search.getByLabel('Search published evidence')).toHaveValue('Gennevilliers');
  await expect(search.getByLabel('Evidence jurisdiction')).toHaveValue('');
  await expect(entry).toBeVisible();
  await expect(rows).toHaveCount(0);
  await page.goForward();
  await expect(rows.getByRole('article')).toHaveCount(7);

  const q=search.getByLabel('Search published evidence');
  await q.fill('30515140900144');
  await q.press('Enter');
  const third=rows.getByRole('article',{name:'SIRET 30515140900144'});
  await expect(rows.getByRole('article')).toHaveCount(1);
  await expect(third).toContainText('TAVERNY');
  await expect(third).toContainText('2023-07-17');
  await expect(third).toContainText('72.19Z');
  await expect(third).toContainText('72.10H');
  await q.fill('2245451');
  await q.press('Enter');
  await expect(reader).toContainText('No selected Sirene records match this search');
  await expect(rows).toHaveCount(0);
  await expect(reader).not.toContainText(/AVENUE|125|1900-01-01|2245451/);
  expect(outbound).toEqual([]);
});

test('French supporting evidence stays out of other jurisdictions, source routes, FEI and downloads',async({page})=>{
  const reader=page.getByRole('region',{name:'French Sirene register evidence'});
  await page.goto('/#/organization?country=PK');
  await expect(page.getByRole('region',{name:'Pakistan supporting source evidence'})).toBeVisible();
  await expect(reader).toHaveCount(0);
  for(const url of [
    '/organization?country=US','/organization?country=FR&record=30515140900128',
    '/partners?country=FR','/evidence?country=FR&q=30515140900128',
    '/organization?country=US&q=30515140900136','/organization?country=FR&record=30515140900086',
    '/partners?country=FR&q=30515140900136','/evidence?country=FR&q=30515140900136',
  ]){
    await page.goto('/#'+url);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(reader).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
  await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
});

const additional=[
  ['30515140900136','Registered seat','ASNIERES-SUR-SEINE','2014-04-14','614a4dd0','4,154'],
  ['30515140900086','Secondary establishment',"SAINT-OUEN-L'AUMONE",'2003-12-01','51466388','4,180'],
] as const;

for(const width of [1440,320]){
  test(`${width}px exact French registry expansions stay independent, searchable and auditable offline`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      const url=new URL(r.request().url());
      if(url.hostname==='127.0.0.1')return r.continue();
      outbound.push(url.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    const href=(siret:string)=>'/#/organization?'+new URLSearchParams({q:siret,country:'FR'});
    await page.goto(href(additional[0][0]));
    const reader=page.getByRole('region',{name:'French Sirene register evidence'});
    const rows=reader.getByRole('region',{name:'Selected establishment entries'});
    const cards=rows.getByRole('article');
    const common=reader.getByRole('article',{name:'Common legal unit: SIREN 305151409'});
    const query=page.getByRole('search').getByLabel('Search published evidence');
    await expect(common).toHaveCount(1);
    await expect(cards).toHaveCount(1);
    await context.setOffline(true);
    for(const [siret,type,city,date,digest,size] of additional){
      if(siret!==additional[0][0]){await query.fill(siret);await query.press('Enter');}
      await expect(page).toHaveURL(href(siret));
      await expect(query).toHaveValue(siret);
      await expect(cards).toHaveCount(1);
      const card=rows.getByRole('article',{name:'SIRET '+siret});
      await expect(card).toContainText(type);
      await expect(card).toContainText(city);
      await expect(card.getByText('Registry creation date',{exact:true}).locator('xpath=following-sibling::dd[1]//time')).toHaveAttribute('datetime',date);
      await expect(card.getByText(/NAF 2008|NAF 2025|FEI|current legal status/)).toHaveCount(0);
      const foldout=card.getByText('Audit source for '+siret,{exact:true}).first();
      await foldout.press('Space');
      await expect(foldout).toBeFocused();
      await expect(card).toContainText('Two matching responses on 2026-12-02');
      await expect(card).toContainText(size+' bytes');
      await expect(card.getByText(/matching_etablissements\[0\]/)).toBeVisible();
      await expect(card.locator('code').nth(1)).toHaveText(new RegExp('^'+digest+'[0-9a-f]{56}$'));
      await expect(card.getByRole('link',{name:'Open exact API endpoint (new tab)'}))
        .toHaveAttribute('href','https://recherche-entreprises.api.gouv.fr/search?q='+siret);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if(siret===additional[0][0])await card.screenshot({path:info.outputPath('fr-sirene-seat-'+width+'.png')});
    }
    await page.goBack();
    await expect(page).toHaveURL(href(additional[0][0]));
    await expect(query).toHaveValue(additional[0][0]);
    await expect(cards).toHaveCount(1);
    await page.goForward();
    await expect(page).toHaveURL(href(additional[1][0]));
    await expect(query).toHaveValue(additional[1][0]);
    await expect(cards).toHaveCount(1);
    await query.fill('3009022753');await query.press('Enter');
    await expect(page).toHaveURL(href('3009022753'));
    await expect(reader).toContainText('No selected Sirene records match this search');
    await expect(cards).toHaveCount(0);
    expect(outbound).toEqual([]);
  });
}

const snapshotKeys=[
  ['00029','FRANCONVILLE','1978-01-01','2024-05-29'],
  ['00037','GENNEVILLIERS','1990-04-01','1993-04-01'],
  ['00045','ASNIERES-SUR-SEINE','1991-07-01','2014-04-14'],
  ['00052','GENNEVILLIERS','1993-01-01',null],
  ['00060','GENNEVILLIERS','1997-10-01','2003-12-31'],
  ['00102','GENNEVILLIERS','2007-05-01',null],
  ['00110','GENNEVILLIERS','2007-05-02',null],
] as const;

for(const width of [320,1440]){
  test(`${width}px historical Sirene snapshot reconciles once and drills through all seven exact records without outbound requests`,async({page,context},info)=>{
    const outbound:string[]=[];
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    await context.route('**/*',request=>{
      const url=new URL(request.request().url());
      if(url.hostname==='127.0.0.1')return request.continue();
      outbound.push(url.href);return request.abort();
    });
    const href=(q='')=>'/#/organization?'+new URLSearchParams(q?{q,country:'FR'}:{country:'FR'});
    await page.setViewportSize({width,height:900});
    await page.goto(href());
    const reader=page.getByRole('region',{name:'French Sirene register evidence'});
    const rows=reader.getByRole('region',{name:'Selected establishment entries'});
    const snapshot=reader.getByRole('region',{name:'Register snapshot: 13 establishment records'});
    const cards=rows.getByRole('article');
    await expect(cards).toHaveCount(13);
    await expect(rows.getByText('Administratively open (A)',{exact:true})).toHaveCount(9);
    await expect(rows.getByText('Administratively closed (F)',{exact:true})).toHaveCount(4);
    await expect(snapshot).toContainText('Captured 2026-12-03 UTC');
    await expect(snapshot).toContainText('not commercial prospecting or solicitation');
    await expect(snapshot).toContainText('Not included in published findings or exports');
    for(const prior of ['00078','00086','00094','00128','00136','00144'])
      await expect(rows.getByRole('article',{name:'SIRET 305151409'+prior,exact:true})).toHaveCount(1);
    await snapshot.getByText('Register snapshot dates and attribution',{exact:true}).press('Space');
    for(const clock of ['2026-12-03T09:08:01','2025-12-06T07:27:22','2026-09-22T10:45:15'])
      await expect(snapshot.getByText(clock,{exact:true})).toBeVisible();
    await expect(snapshot).toContainText('did not give update timestamps');
    await expect(snapshot.getByText('2025-12-05T18:24:41',{exact:true})).toHaveCount(0);
    await context.setOffline(true);

    const first='30515140900029';
    const link=rows.getByRole('link',{name:'View only SIRET '+first,exact:true});
    await link.press('Enter');
    await expect(page).toHaveURL(href(first));
    await expect(rows.getByRole('heading',{name:'SIRET '+first,exact:true})).toBeFocused();
    await expect(cards).toHaveCount(1);
    await page.goBack();
    await expect(link).toBeFocused();
    await expect(cards).toHaveCount(13);
    await page.goForward();
    await expect(rows.getByRole('heading',{name:'SIRET '+first,exact:true})).toBeFocused();

    const search=page.getByRole('search').getByLabel('Search published evidence');
    const query=async(q:string)=>{
      await search.fill(q);await search.press('Enter');
      await expect(page).toHaveURL(href(q));
    };
    for(const [nic,city,created,closed] of snapshotKeys){
      const key='305151409'+nic;
      if(key!==first)await query(key);
      const card=rows.getByRole('article',{name:'SIRET '+key,exact:true});
      await expect(cards).toHaveCount(1);
      await expect(card).toContainText(city);
      await expect(card.getByText('Registry creation date',{exact:true}).locator('xpath=following-sibling::dd[1]//time')).toHaveAttribute('datetime',created);
      await expect(card).toContainText(closed?'Administratively closed (F)':'Administratively open (A)');
      const closure=card.getByText('Registry closure date',{exact:true}).locator('xpath=following-sibling::dd[1]');
      if(closed)await expect(closure.locator('time')).toHaveAttribute('datetime',closed);
      else await expect(closure).toHaveText('Not supplied');
      await expect(card).not.toContainText(/NAF 2008|NAF 2025|September 2023|3002806856|2026-12-03T09:08:01/);
      await card.getByText('Audit source for '+key,{exact:true}).press('Space');
      await expect(card).toContainText('/results/0/matching_etablissements/0');
      await expect(card.locator('code').nth(1)).toHaveText(/^[a-f0-9]{64}$/);
      await expect(card.getByRole('link',{name:'Open exact API endpoint (new tab)'}))
        .toHaveAttribute('href','https://recherche-entreprises.api.gouv.fr/search?q='+key);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if(key===first)await card.screenshot({path:info.outputPath('sirene-franconville-'+width+'.png')});
    }
    await query('2014-04-14');
    await expect(cards).toHaveCount(2);
    await expect(rows.getByRole('article',{name:'SIRET 30515140900045'})).toContainText('Administratively closed (F)');
    await expect(rows.getByRole('article',{name:'SIRET 30515140900136'})).toContainText('Registered seat');
    await query('30515140900078');
    await expect(cards).toHaveCount(1);
    await expect(reader.getByRole('region',{name:'French administrative inspection evidence'})).toContainText('2024-03-29');
    await query('30515140900144');
    await expect(cards).toHaveCount(1);
    await expect(reader.getByRole('region',{name:'French administrative inspection evidence'})).toHaveCount(0);
    for(const negative of ['30515140900028','30457843800029','3002806856']){
      await query(negative);
      await expect(reader).toContainText('No selected Sirene records match this search');
      await expect(rows).toHaveCount(0);
    }
    expect(errors).toEqual([]);
    expect(outbound).toEqual([]);
  });
}

const bioHistorical=[
  ['34789798500029','1990-06-02','1992-07-15'],
  ['34789798500037','1992-07-15','1992-11-01'],
  ['34789798500045','1992-11-01',null],
] as const;

for(const width of [320,1440]){
  test(`${width}px BIOCYTEX is a separate exact administrative cohort in the same offline reader`,async({page,context},info)=>{
    const outbound:string[]=[];
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    await context.route('**/*',request=>{
      const url=new URL(request.request().url());
      if(url.hostname==='127.0.0.1')return request.continue();
      outbound.push(url.href);return request.abort();
    });
    const href=(q='',country='FR',view='organization')=>'/#/'+view+'?'+new URLSearchParams(q?{q,country}:{country});
    await page.setViewportSize({width,height:900});
    await page.goto(href());
    const reader=page.getByRole('region',{name:'French Sirene register evidence'});
    const rows=reader.getByRole('region',{name:'Selected establishment entries'});
    const cards=rows.getByRole('article');
    await expect(cards).toHaveCount(13);
    await expect(reader.getByRole('region',{name:'Register snapshot: 13 establishment records'})).toBeVisible();
    await context.setOffline(true);
    await reader.getByRole('link',{name:'View BIOCYTEX registry evidence (SIREN 347897985)'}).press('Enter');
    await expect(page).toHaveURL(href('347897985'));
    const snapshot=reader.getByRole('region',{name:'Register snapshot: 3 establishment records'});
    await expect(snapshot.getByRole('heading')).toBeFocused();
    await expect(snapshot).toContainText('SIREN 347897985 (BIOCYTEX)');
    await expect(snapshot).toContainText('1 administratively open · 2 administratively closed');
    await expect(snapshot).toContainText('Not included in published findings or exports');
    await expect(snapshot).toContainText('not commercial prospecting or solicitation');
    await snapshot.getByText('Register snapshot dates and attribution',{exact:true}).press('Space');
    for(const stamp of ['2026-12-03T09:52:25','2025-12-06T08:35:36','2026-09-22T16:08:11'])
      await expect(snapshot.getByText(stamp,{exact:true})).toBeVisible();
    await expect(snapshot).toContainText('This does not indicate consent');
    await expect(snapshot).toContainText('did not give update timestamps');
    await expect(cards).toHaveCount(3);
    await expect(reader).not.toContainText(/305151409|SAS \(registry code|NAF 2008|NAF 2025|ALLAUCH|MARSEILLE/);
    await expect(reader.getByRole('region',{name:'French administrative inspection evidence'})).toHaveCount(0);
    const search=page.getByRole('search').getByLabel('Search published evidence');
    const query=async(q:string)=>{
      await search.fill(q);await search.press('Enter');
      await expect(page).toHaveURL(href(q));
    };
    const link=rows.getByRole('link',{name:'View only SIRET '+bioHistorical[0][0],exact:true});
    await link.press('Enter');
    await expect(rows.getByRole('heading',{name:'SIRET '+bioHistorical[0][0],exact:true})).toBeFocused();
    await page.goBack();
    await expect(link).toBeFocused();
    await expect(cards).toHaveCount(3);
    await page.goForward();
    await expect(page).toHaveURL(href(bioHistorical[0][0]));
    for(const [key,created,closed] of bioHistorical){
      await query(key);
      await expect(cards).toHaveCount(1);
      const card=rows.getByRole('article',{name:'SIRET '+key,exact:true});
      await expect(card).toContainText(closed?'Secondary establishment':'Registered seat');
      await expect(card).toContainText(closed?'Administratively closed (F)':'Administratively open (A)');
      await expect(card.getByText('Registry creation date',{exact:true}).locator('xpath=following-sibling::dd[1]//time')).toHaveAttribute('datetime',created);
      const closure=card.getByText('Registry closure date',{exact:true}).locator('xpath=following-sibling::dd[1]');
      if(closed)await expect(closure.locator('time')).toHaveAttribute('datetime',closed);
      else await expect(closure).toHaveText('Not supplied');
      await card.getByText('Audit source for '+key,{exact:true}).press('Space');
      await expect(card).toContainText('/results/0/matching_etablissements/0');
      await expect(card.getByRole('link')).toHaveCount(0);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if(key===bioHistorical[0][0])await card.screenshot({path:info.outputPath('sirene-biocytex-'+width+'.png')});
    }
    for(const negative of ['34789798500028','BIOCYTE','ALLAUCH','34789798']){
      await query(negative);
      await expect(reader).toContainText('No selected Sirene records match this search');
      await expect(snapshot).toHaveCount(0);
      await expect(cards).toHaveCount(0);
    }
    await query('30515140900078');
    await expect(reader.getByRole('region',{name:'French administrative inspection evidence'})).toContainText('2024-03-29');
    await expect(cards).toHaveCount(1);
    await context.setOffline(false);
    await page.goto(href(bioHistorical[0][0],'FR','evidence'));
    await expect(reader).toHaveCount(0);
    await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
    await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
    expect(outbound).toEqual([]);
    expect(errors).toEqual([]);
  });
}

const agroKeys=[
  ['30457843800018','1975-01-01','2021-01-08'],
  ['30457843800026','1997-11-03',null],
] as const;

for(const width of [320,1440]){
  test(`${width}px AGRO BIO exact administrative cohort does not create geographic, ownership or export evidence`,async({page,context},info)=>{
    const outbound:string[]=[];
    const errors:string[]=[];
    page.on('pageerror',err=>errors.push(err.message));
    await context.route('**/*',request=>{
      const url=new URL(request.request().url());
      if(url.hostname==='127.0.0.1')return request.continue();
      outbound.push(url.href);return request.abort();
    });
    const root='/#/organization?country=FR';
    const href=(q:string)=>'/#/organization?'+new URLSearchParams({q,country:'FR'});
    await page.setViewportSize({width,height:900});
    await page.goto(root);
    const reader=page.getByRole('region',{name:'French Sirene register evidence'});
    const cohort=reader.getByRole('link',{name:'View AGRO BIO registry evidence (SIREN 304578438)',exact:true});
    const rows=reader.getByRole('region',{name:'Selected establishment entries'});
    const cards=rows.getByRole('article');
    await expect(cards).toHaveCount(13);
    await expect(reader.getByRole('link',{name:'View BIOCYTEX registry evidence (SIREN 347897985)',exact:true})).toBeVisible();
    await context.setOffline(true);
    await cohort.press('Enter');
    await expect(page).toHaveURL(href('304578438'));
    const snapshot=reader.getByRole('region',{name:'Register snapshot: 2 establishment records'});
    await expect(snapshot.getByRole('heading')).toBeFocused();
    await expect(snapshot).toContainText('SIREN 304578438 (AGRO BIO)');
    await expect(snapshot).toContainText('1 administratively open · 1 administratively closed');
    await expect(snapshot).toContainText('Captured 2026-12-03 UTC');
    await expect(snapshot).toContainText('not commercial prospecting or solicitation');
    await expect(snapshot).toContainText('Not included in published findings or exports');
    await expect(reader).not.toContainText(/STAGO-019|305151409|347897985|VILLENY|LA FERTE|NAF 2008/i);
    await snapshot.getByText('Register snapshot dates and attribution',{exact:true}).press('Space');
    for(const clock of ['2026-12-03T09:07:35','2025-12-06T05:15:44','2026-10-05T18:04:31'])
      await expect(snapshot.getByText(clock,{exact:true})).toBeVisible();
    await expect(snapshot).toContainText('This does not indicate consent');
    await expect(snapshot).toContainText('matched establishment records did not give update timestamps');
    await expect(cards).toHaveCount(2);
    await expect(rows.getByRole('article',{name:'SIRET 30457843800026',exact:true})).toHaveCount(1);
    await page.goBack();
    await expect(page).toHaveURL(root);
    await expect(cohort).toBeFocused();
    await expect(cards).toHaveCount(13);
    await page.goForward();
    await expect(snapshot.getByRole('heading')).toBeFocused();
    const closedLink=rows.getByRole('link',{name:'View only SIRET 30457843800018',exact:true});
    await closedLink.press('Enter');
    await expect(rows.getByRole('heading',{name:'SIRET 30457843800018',exact:true})).toBeFocused();
    await page.goBack();
    await expect(closedLink).toBeFocused();
    await expect(cards).toHaveCount(2);
    await page.goForward();
    await expect(page).toHaveURL(href('30457843800018'));

    const search=page.getByRole('search').getByLabel('Search published evidence');
    const query=async(q:string)=>{
      await search.fill(q);await search.press('Enter');
      await expect(page).toHaveURL(href(q));
    };
    for(const [key,created,closed] of agroKeys){
      await query(key);
      const card=rows.getByRole('article',{name:'SIRET '+key,exact:true});
      await expect(cards).toHaveCount(1);
      await expect(card).toContainText(closed?'Secondary establishment':'Registered seat');
      await expect(card).toContainText(closed?'Administratively closed (F)':'Administratively open (A)');
      const field=(label:string)=>card.getByText(label,{exact:true}).and(card.locator('dt')).locator('xpath=following-sibling::dd[1]');
      await expect(field('Registry creation date').locator('time')).toHaveAttribute('datetime',created);
      if(closed)await expect(field('Registry closure date').locator('time')).toHaveAttribute('datetime',closed);
      else await expect(field('Registry closure date')).toHaveText('Not supplied');
      await card.getByText('Audit source for '+key,{exact:true}).press('Space');
      await expect(card).toContainText('/results/0/matching_etablissements/0');
      await expect(card.getByRole('link')).toHaveCount(0);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if(closed)await card.screenshot({path:info.outputPath('sirene-agrobio-'+width+'.png')});
    }
    for(const negative of ['30457843800019','3045784380002','AGRO','STAGO-019','VILLENY','2021-01-08']){
      await query(negative);
      await expect(reader).toContainText('No selected Sirene records match this search');
      await expect(snapshot).toHaveCount(0);
      await expect(cards).toHaveCount(0);
    }
    await query('347897985');
    await expect(cards).toHaveCount(3);
    await expect(snapshot).toHaveCount(0);
    await query('30515140900078');
    await expect(reader.getByRole('region',{name:'French administrative inspection evidence'})).toContainText('2024-03-29');

    await page.goto('/#/organization?geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace');
    const atlas=page.getByRole('region',{name:'Global evidence atlas'});
    const table=atlas.getByRole('table',{name:'Geography, role and source evidence'});
    const atlasSearch=atlas.getByLabel('Search atlas evidence');
    await expect(table.locator('tbody tr')).toHaveCount(2);
    for(const exact of ['30457843800018','30457843800026']){
      await atlasSearch.fill(exact);await atlasSearch.press('Enter');
      await expect(table).toHaveCount(0);
      await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(0);
      await page.goBack();
      await expect(table.locator('tbody tr')).toHaveCount(2);
    }
    await context.setOffline(false);
    await page.goto('/#/evidence?q=30457843800018&country=FR');
    await expect(reader).toHaveCount(0);
    await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
    await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
    expect(outbound).toEqual([]);
    expect(errors).toEqual([]);
  });
}

for(const width of [320,1440]){
  test(`${width}px STAGO BIOCARE exact administrative seat remains source scoped and offline`,async({page,context},info)=>{
    const outbound:string[]=[],errors:string[]=[];
    page.on('pageerror',err=>errors.push(err.message));
    await context.route('**/*',request=>{
      const url=new URL(request.request().url());
      if(url.hostname==='127.0.0.1')return request.continue();
      outbound.push(url.href);return request.abort();
    });
    const siren='841025711',siret='84102571100018';
    const initial='/#/organization?country=FR';
    const href=(q:string)=>'/#/organization?'+new URLSearchParams({q,country:'FR'});
    await page.setViewportSize({width,height:900});
    await page.goto(initial);
    const reader=page.getByRole('region',{name:'French Sirene register evidence'});
    const cohort=reader.getByRole('link',{name:'View STAGO BIOCARE registry evidence (SIREN '+siren+')',exact:true});
    const rows=reader.getByRole('region',{name:'Selected establishment entries'});
    const cards=rows.getByRole('article');
    const snapshot=reader.getByRole('region',{name:'Register snapshot: 1 establishment record',exact:true});
    await expect(cards).toHaveCount(13);
    await expect(cohort).toHaveCount(1);
    await context.setOffline(true);
    await cohort.press('Enter');
    await expect(page).toHaveURL(href(siren));
    await expect(snapshot.getByRole('heading')).toBeFocused();
    await expect(snapshot).toContainText('1 administratively open · 0 administratively closed');
    await expect(snapshot).toContainText('Captured 2026-12-04 UTC');
    await expect(snapshot).toContainText('not commercial prospecting or solicitation');
    await expect(snapshot).toContainText('Not included in published findings or exports');
    await snapshot.getByText('Register snapshot dates and attribution',{exact:true}).press('Space');
    for(const clock of ['2026-12-03T10:19:20','2025-12-06T06:11:53','2026-09-25T20:53:50'])
      await expect(snapshot.getByText(clock,{exact:true})).toBeVisible();
    await expect(snapshot).toContainText('opposition to commercial prospecting recorded in RNE');
    await expect(snapshot).toContainText('exact matched establishment records did not give update timestamps');
    await expect(reader).not.toContainText(/NAF 2008|NAF 2025|Registered municipality|BOAMP|305151409|304578438|347897985/);
    await snapshot.screenshot({path:info.outputPath('sirene-biocare-snapshot-'+width+'.png')});
    await page.goBack();
    await expect(cohort).toBeFocused();
    await expect(cards).toHaveCount(13);
    await page.goForward();
    await expect(snapshot.getByRole('heading')).toBeFocused();

    const link=rows.getByRole('link',{name:'View only SIRET '+siret,exact:true});
    await link.press('Enter');
    await expect(page).toHaveURL(href(siret));
    const card=rows.getByRole('article',{name:'SIRET '+siret,exact:true});
    await expect(card.getByRole('heading')).toBeFocused();
    await expect(cards).toHaveCount(1);
    await expect(card).toContainText('Registered seat');
    await expect(card).toContainText('Administratively open (A)');
    await expect(card.locator('time[datetime="2018-06-29"]')).toHaveCount(1);
    await expect(card.getByText('Not supplied',{exact:true})).toBeVisible();
    await card.getByText('Audit source for '+siret,{exact:true}).press('Space');
    await expect(card).toContainText('/results/0/matching_etablissements/0');
    await expect(card.getByRole('link')).toHaveCount(0);
    await card.screenshot({path:info.outputPath('sirene-biocare-seat-'+width+'.png')});
    await page.goBack();
    await expect(link).toBeFocused();
    await page.goForward();
    await expect(card.getByRole('heading')).toBeFocused();

    const search=page.getByRole('search').getByLabel('Search published evidence');
    const query=async(q:string)=>{
      await search.fill(q);await search.press('Enter');
      await expect(page).toHaveURL(href(q));
    };
    for(const key of ['84102571100019','8410257110001','84102571','00018','BIOCARE']){
      await query(key);
      await expect(card).toHaveCount(0);
      await expect(snapshot).toHaveCount(0);
    }
    await query('STAGO BIOCARE');
    await expect(card).toHaveCount(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.evaluate(q=>{location.hash='/organization?q='+q;},siret);
    await expect(card).toHaveCount(0);
    await expect(reader.getByRole('link',{name:'View French Sirene evidence'})).toBeVisible();
    await page.evaluate(q=>{location.hash='/organization?country=GB&q='+q;},siret);
    await expect(reader).toHaveCount(0);
    await page.evaluate(()=>{location.hash='/organization?geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace';});
    const atlas=page.getByRole('region',{name:'Global evidence atlas'});
    const atlasTable=atlas.getByRole('table',{name:'Geography, role and source evidence'});
    await expect(atlasTable.locator('tbody tr')).toHaveCount(2);
    const atlasSearch=atlas.getByLabel('Search atlas evidence');
    await atlasSearch.fill(siret);await atlasSearch.press('Enter');
    await expect(atlasTable).toHaveCount(0);
    await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(0);
    await page.goBack();
    await expect(atlasTable.locator('tbody tr')).toHaveCount(2);
    await context.setOffline(false);
    await page.goto('/#/evidence?q='+siret+'&country=FR');
    await expect(reader).toHaveCount(0);
    await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
    await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
    expect(outbound).toEqual([]);
    expect(errors).toEqual([]);
  });
}

for(const width of [320,1440]){
  test(`${width}px Holding Groupe Diagnostic seat is an exact, offline administrative record only`,async({page,context},info)=>{
    const outbound:string[]=[],errors:string[]=[];
    page.on('pageerror',err=>errors.push(err.message));
    await context.route('**/*',request=>{
      const url=new URL(request.request().url());
      if(url.hostname==='127.0.0.1')return request.continue();
      outbound.push(url.href);return request.abort();
    });
    const siren='808514277',siret='80851427700017',name='HOLDING GROUPE DIAGNOSTIC';
    const href=(q:string)=>'/#/organization?'+new URLSearchParams({q,country:'FR'});
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization?country=FR');
    const reader=page.getByRole('region',{name:'French Sirene register evidence'});
    const cohort=reader.getByRole('link',{name:`View ${name} registry evidence (SIREN ${siren})`,exact:true});
    const rows=reader.getByRole('region',{name:'Selected establishment entries'});
    const cards=rows.getByRole('article');
    const snapshot=reader.getByRole('region',{name:'Register snapshot: 1 establishment record',exact:true});
    await expect(cards).toHaveCount(13);
    await expect(cohort).toHaveCount(1);
    await context.setOffline(true);
    await cohort.press('Enter');
    await expect(page).toHaveURL(href(siren));
    await expect(snapshot.getByRole('heading')).toBeFocused();
    await expect(snapshot).toContainText(`1 administratively open · 0 administratively closed for SIREN ${siren} (${name})`);
    await expect(snapshot).toContainText('Captured 2026-12-04 UTC');
    await expect(snapshot).toContainText('not a count of physical sites or subsidiaries');
    await expect(snapshot).toContainText('not commercial prospecting or solicitation');
    await expect(snapshot).toContainText('Not included in published findings or exports');
    await snapshot.getByText('Register snapshot dates and attribution',{exact:true}).press('Space');
    const clock=(label:string)=>snapshot.locator('dt').filter({hasText:label}).locator('+ dd');
    await expect(clock('DINUM index field (legal-unit result)')).toHaveText('2026-12-03T09:39:54');
    await expect(clock('Insee legal-unit update field')).toHaveText('2025-12-06T10:37:55');
    await expect(clock('RNE legal-unit update field')).toHaveText('2026-09-25T04:02:27');
    await expect(snapshot).toContainText('opposition to commercial prospecting recorded in RNE');
    await expect(snapshot).toContainText('the exact matched establishment records did not give update timestamps');
    await snapshot.getByText('Audit source for '+siren,{exact:true}).press('Space');
    await expect(snapshot).toContainText('c78ce9196df1b0939f31371f56a7c3ba9ef2c2ce0a430439063370536155859e');
    await expect(reader.getByRole('link',{name:'Licence Ouverte 2.0 (new tab)',exact:true})).toHaveAttribute('href','https://www.data.gouv.fr/pages/legal/licences/etalab-2-0');
    await expect(reader.getByRole('link',{name:'Insee Sirene dataset (new tab)',exact:true})).toHaveAttribute('href',/data\.gouv\.fr\/datasets\/base-sirene-/);
    await expect(reader).not.toContainText(/Registered municipality|NAF 2008|NAF 2025|401011168|511603987|989844345|841025711/);
    await snapshot.screenshot({path:info.outputPath('sirene-hgd-snapshot-'+width+'.png')});
    await page.goBack();
    await expect(cohort).toBeFocused();
    await expect(cards).toHaveCount(13);
    await page.goForward();
    await expect(snapshot.getByRole('heading')).toBeFocused();

    const link=rows.getByRole('link',{name:'View only SIRET '+siret,exact:true});
    await link.press('Enter');
    await expect(page).toHaveURL(href(siret));
    const card=rows.getByRole('article',{name:'SIRET '+siret,exact:true});
    await expect(card.getByRole('heading')).toBeFocused();
    await expect(cards).toHaveCount(1);
    await expect(card).toContainText('Registered seat');
    await expect(card).toContainText('Administratively open (A)');
    await expect(card.locator('time[datetime="2014-12-12"]')).toHaveCount(1);
    await expect(card.getByText('Not supplied',{exact:true})).toBeVisible();
    await card.getByText('Audit source for '+siret,{exact:true}).press('Space');
    await expect(card).toContainText('/results/0/matching_etablissements/0');
    await expect(card).toContainText('6da506a324ea21dbd8db85018ce6d9af28de2edd2c68901568fdc60f427b9c03');
    await expect(card.getByRole('link')).toHaveCount(0);
    await card.screenshot({path:info.outputPath('sirene-hgd-seat-'+width+'.png')});
    await page.goBack();
    await expect(link).toBeFocused();
    await page.goForward();
    await expect(card.getByRole('heading')).toBeFocused();

    const search=page.getByRole('search').getByLabel('Search published evidence');
    const query=async(q:string)=>{
      await search.fill(q);await search.press('Enter');
      await expect(page).toHaveURL(href(q));
    };
    for(const key of ['80851427700018','8085142770001','80851427','00017','HGD','HOLDING GROUPE','SIRET '+siret]){
      await query(key);
      await expect(card).toHaveCount(0);
      await expect(snapshot).toHaveCount(0);
    }
    await query(name);
    await expect(card).toHaveCount(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.evaluate(q=>{location.hash='/organization?q='+q;},siret);
    await expect(card).toHaveCount(0);
    await expect(reader.getByRole('link',{name:'View French Sirene evidence'})).toBeVisible();
    await page.evaluate(q=>{location.hash='/organization?country=GB&q='+q;},siret);
    await expect(reader).toHaveCount(0);
    await page.evaluate(()=>{location.hash='/organization?geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace';});
    const atlas=page.getByRole('region',{name:'Global evidence atlas'});
    const atlasTable=atlas.getByRole('table',{name:'Geography, role and source evidence'});
    await expect(atlasTable.locator('tbody tr')).toHaveCount(2);
    const atlasSearch=atlas.getByLabel('Search atlas evidence');
    await atlasSearch.fill(siret);await atlasSearch.press('Enter');
    await expect(atlasTable).toHaveCount(0);
    await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(0);
    await context.setOffline(false);
    await page.goto('/#/evidence?q='+siret+'&country=FR');
    await expect(reader).toHaveCount(0);
    await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
    await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
    expect(outbound).toEqual([]);
    expect(errors).toEqual([]);
  });
}
