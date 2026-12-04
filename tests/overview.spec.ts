import {expect,test} from '@playwright/test';
test('desktop executive questions drill to original evidence and preserve browser history',async({page})=>{
  await page.goto('/');
  await expect(page.getByRole('region',{name:'Executive questions'}).getByRole('link')).toHaveCount(6);
  await page.getByRole('link',{name:/What does the group make and sell/}).click();
  await page.getByRole('link',{name:/FDP Assay-20 Test Kit/}).click();
  await expect(page.getByRole('heading',{name:'FDP Assay-20 Test Kit'})).toBeVisible();
  await expect(page.getByRole('article',{name:'FDP Assay-20 Test Kit'})).toBeFocused();
  await expect(page.getByRole('link',{name:/open original source/i})).toHaveAttribute('href',/ID=K852848$/);
  await page.reload();
  await expect(page.getByRole('heading',{name:'FDP Assay-20 Test Kit'})).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading',{name:'Products & materials'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'FDP Assay-20 Test Kit'})).toHaveCount(0);
  await page.screenshot({path:'test-results/desktop-products.png'});
});
test('mobile search/filter and unavailable coverage do not fabricate records',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/overview?country=US');
  await page.getByLabel('Search published evidence').fill('k852848');
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await page.locator('.app-more summary').press('Enter');
  await page.getByRole('navigation',{name:'More workspaces',exact:true}).getByRole('link',{name:'Global trade',exact:true}).click();
  await expect(page).toHaveURL(/#\/trade\?q=k852848&country=US/);
  await expect(page.getByText('No published records match these filters.',{exact:false})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.goBack();
  await expect(page.getByRole('link',{name:/FDP Assay-20 Test Kit/})).toBeVisible();
  await page.screenshot({path:'test-results/mobile-overview.png',fullPage:true});
});
test('malformed release is not rendered',async({page})=>{
  await page.route(/\/data\/release\.json\?v=[a-f0-9]{64}$/,route=>route.fulfill({json:{schemaVersion:'untrusted'}}));
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('could not be loaded');
  await expect(page.getByText('FDP Assay-20 Test Kit')).toHaveCount(0);
});

test('catalogue reference drills into distinct documented roles, not shipments',async({page})=>{
  await page.goto('/#/products?q=00801');
  await page.getByRole('article',{name:'Catalogue reference 00801'}).getByRole('link',{name:/Open catalogue evidence.*North America/}).click();
  await expect(page.getByRole('heading',{name:'Same catalogue reference: 00801'})).toBeVisible();
  await page.getByRole('link',{name:'Tcoag Deutschland GmbH: manufacturing establishment',exact:true}).click();
  await expect(page).toHaveURL(/#\/organization\?q=00801&record=partner-tcoag-makes-00801/);
  await expect(page.getByText('Official indexed record; direct-file download not verified')).toBeVisible();
  await expect(page.getByText(/not evidence of any specific shipment/)).toBeVisible();
  await expect(page.getByText(/Lehbrinksweg 59/)).toBeVisible();
  await page.getByRole('link',{name:'Lemgo instruments and consumables site',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Lemgo instruments and consumables site'})).toBeVisible();
  await page.goBack();
  await page.getByRole('link',{name:'Diagnostica Stago S.A.S.: device owner',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Diagnostica Stago S.A.S.: device owner'})).toBeVisible();
  await page.locator('.app-more summary').press('Enter');
  await page.getByRole('navigation',{name:'More workspaces',exact:true}).getByRole('link',{name:'Global trade',exact:true}).click();
  await expect(page.getByText(/No published records match these filters/)).toBeVisible();
});

test('trade view separates record counts, rejected entry and archive availability',async({page})=>{
  await page.goto('/#/trade');
  await expect(page.getByText(/4 of 6 attempted archive groups/)).toBeVisible();
  await expect(page.getByText(/128 of 131 currently listed months have upstream-reported whole ZIP hashes/)).toBeVisible();
  const currentAudit=page.getByRole('link',{name:'Review the current Shipment Details coverage audit (new tab)',exact:true});
  await expect(currentAudit).toBeVisible();
  await expect(currentAudit).toHaveAttribute('href',/dcbdb1ea86b13ce62050f73fd0df6f000346a908\/docs\/lanes\/g-current-archive-receipt-reconciliation\.md$/);
  await expect(currentAudit).toHaveAttribute('rel','noreferrer');
  await page.getByRole('region',{name:'Findings you can verify'}).getByRole('link',{name:/Tcoag Ireland Limited/}).click();
  await expect(currentAudit).toBeVisible();
  await expect(page.getByText(/no evidence of physical shipment/)).toBeVisible();
  await expect(page.getByRole('link',{name:/open original source/i})).toHaveAttribute('href',/Import_Refusal_2024-present.zip$/);
});

test('out-of-filter related link changes scope deliberately, with browser Back',async({page})=>{
  await page.goto('/#/products?q=STA-Maxi+Reducer&record=product-sta-maxi-reducer');
  await expect(page.getByText(/Outside your filters/).first()).toBeVisible();
  await page.getByRole('link',{name:'Tcoag Deutschland GmbH: manufacturing establishment',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Tcoag Deutschland GmbH: manufacturing establishment'})).toBeVisible();
  await expect(page).toHaveURL(/q=00801/);
  await page.goBack();
  await expect(page.getByLabel('Search published evidence')).toHaveValue('STA-Maxi Reducer');
});
test('executive metrics reconcile with filtered findings and distinct source register',async({page})=>{
  await page.goto('/#/overview?q=00801');
  const summary=page.getByRole('region',{name:'Evidence at a glance'});
  await expect(summary.getByRole('link',{name:/7 Documented findings/})).toBeVisible();
  await expect(summary.getByRole('link',{name:/5 Public source records/})).toBeVisible();
  await expect(summary.getByRole('link',{name:/0 FDA refusal lines/})).toBeVisible();
  await summary.getByRole('link',{name:/Public source records/}).click();
  await expect(page).toHaveURL(/evidence\?q=00801/);
  const sources=page.getByRole('region',{name:'Public sources in view'});
  await expect(sources.getByRole('link')).toHaveCount(5);
  await expect(sources.getByRole('link',{name:/Vietnam device declaration/})).toContainText('3 findings');
});
test('scoped refusal report stays separate from filtered trade findings',async({page})=>{
  await page.goto('/#/trade?q=00801');
  const scope=page.getByRole('region',{name:/two manufacturer identities checked/});
  await expect(scope.getByText(/4,014 refusal lines across 240 reconciled/)).toBeVisible();
  await expect(scope.getByText(/does not establish zero company-wide refusals/)).toBeVisible();
  await expect(scope.getByText(/France:.*3003565434.*3,114/)).toBeVisible();
  await expect(scope.getByText(/Ireland:.*3009022753.*900/)).toBeVisible();
  await expect(page.getByText(/4 of 6 attempted archive groups/)).toBeVisible();
  await expect(page.getByText(/No published records match these filters/)).toBeVisible();
  await page.getByRole('link',{name:'Clear filters'}).click();
  await expect(page.getByRole('region',{name:'Findings you can verify'}).getByRole('link')).toHaveCount(2);
});
test('product passports keep catalogue and trading-role evidence separate under filters',async({page})=>{
  await page.goto('/#/products?q=00801');
  const passport=page.getByRole('article',{name:'Catalogue reference 00801'});
  await expect(passport.getByRole('heading',{name:'STA-Maxi Reducer'})).toBeVisible();
  await expect(passport.getByRole('link',{name:/Open catalogue evidence/})).toHaveCount(3);
  await expect(passport.getByRole('link',{name:/manufacturing establishment/})).toBeVisible();
  await expect(passport.getByRole('link',{name:/device owner/})).toBeVisible();
  await expect(page.getByRole('article',{name:'Catalogue reference 58832'})).toHaveCount(0);
  await page.getByLabel('Evidence jurisdiction').selectOption('VN');
  await expect(passport.getByRole('link',{name:/Open catalogue evidence/})).toHaveCount(0);
  await expect(passport.getByRole('link',{name:/indexed insert/})).toBeVisible();
  await passport.getByRole('link',{name:/manufacturing establishment/}).click();
  await expect(page).toHaveURL(/organization\?q=00801&country=VN/);
  await expect(page.getByText(/Lehbrinksweg 59/)).toBeVisible();
  await page.goBack();
  await expect(passport).toBeVisible();
});

test('catalogue passports retain existing leading-zero refs and separate edition scope on mobile',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/products');
  const pass=page.getByRole('region',{name:'Explore catalogue references'});
  await expect(pass.getByRole('article')).toHaveCount(30);
  for(const ref of ['00760','00797','00801','58832','58833']) {
    await expect(pass.getByRole('article',{name:'Catalogue reference '+ref})).toBeVisible();
  }
  const product=pass.getByRole('article',{name:'Catalogue reference 58833'});
  await expect(product.getByRole('link')).toHaveCount(2);
  await expect(product.getByRole('link',{name:/manufactur|device owner/i})).toHaveCount(0);
  await product.getByRole('link',{name:/2024 · Portuguese · Brazil/}).click();
  await expect(page).toHaveURL(/record=product-catalogue-br-58833/);
  const detail=page.getByRole('article',{name:'TA-4V platelet aggregometer'});
  await expect(detail.getByText('Catalogue file edition',{exact:true})).toBeVisible();
  for(const item of ['2024','Portuguese','Brazil','Not asserted']) {
    await expect(detail.getByRole('region',{name:'File and review details'}).getByText(item,{exact:true})).toBeVisible();
  }
  await expect(detail.getByRole('region',{name:'Facts recorded for this reference'}).getByText('PDF page(s) 21',{exact:true})).toBeVisible();
  await expect(detail.getByText(/no local authorization, lot, shipment/)).toBeVisible();
  await expect(detail.getByRole('link',{name:/open original source/i})).toHaveAttribute('href',/^https:\/\/www\.stago-br\.com\//);
  const jurisdictions=page.getByLabel('Evidence jurisdiction');
  // Brazil's publication label is still not a jurisdiction for this canonical claim.
  // The independently sourced Anvisa reader has its own supporting option.
  await expect(jurisdictions.locator(':scope > option[value="BR"]')).toHaveCount(0);
  await expect(jurisdictions.locator('optgroup[label="Supporting product records"] option[value="BR"]')).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.goBack();
  await expect(pass.getByRole('article',{name:'Catalogue reference 58833'})).toBeVisible();
  await page.screenshot({path:'test-results/mobile-catalogue-expansion.png',fullPage:true});
});

test('catalogue facts, file scope and related REF stay readable when all outbound requests are blocked',async({page,context})=>{
  const attempted:string[]=[];
  await context.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.hostname==='127.0.0.1')return r.continue();
    attempted.push(url.href);
    return r.abort();
  });
  await page.goto('/#/products?q=58833');
  const card=page.getByRole('article',{name:'Catalogue reference 58833'});
  await card.getByRole('link',{name:/Open catalogue evidence · REF 58833 · 2024 · Portuguese · Brazil/}).click();
  const reader=page.getByRole('region',{name:'Catalogue source reader'});
  const facts=reader.getByRole('region',{name:'Facts recorded for this reference'});
  for(const value of ['58833','TA-4V','PDF page(s) 21'])await expect(facts.getByText(value,{exact:true})).toBeVisible();
  const file=reader.getByRole('region',{name:'File and review details'});
  for(const value of ['2024','Portuguese','Brazil','Not asserted','Original PDF checked and hashed']){
    await expect(file.getByText(value,{exact:true})).toBeVisible();
  }
  await expect(reader.getByText(/not the complete catalogue or a reproduction/)).toBeVisible();
  await expect(reader.getByText(/not a country of sale or regulatory jurisdiction/)).toBeVisible();
  await expect(reader.getByRole('link',{name:/Open original source/})).toHaveAttribute('target','_blank');
  await file.getByText('Show file fingerprint',{exact:true}).click();
  await expect(file.locator('code')).toHaveText(/^[0-9a-f]{64}$/);
  await page.getByRole('link',{name:/TA-4V platelet aggregometer · REF 58833 · 2022/}).click();
  await expect(page).toHaveURL(/record=product-catalogue-en-58833/);
  await expect(reader.getByText('No region specified',{exact:true})).toBeVisible();
  await page.goBack();
  await expect(reader.getByText('Brazil',{exact:true})).toBeVisible();
  const fileIndex=reader.getByRole('region',{name:'Other parsed references in this file'});
  await expect(fileIndex.getByRole('link')).toHaveCount(4);
  await fileIndex.getByRole('link',{name:/Read REF 00760/}).click();
  await expect(page).toHaveURL(/q=00760&record=product-catalogue-br-00760/);
  await expect(facts.getByText('STA-Micro Reducer',{exact:true})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/q=58833&record=product-catalogue-br-58833/);
  expect(context.pages()).toHaveLength(1);
  expect(attempted).toEqual([]);
  await page.screenshot({path:'test-results/catalogue-no-outbound-reader.png',fullPage:true});
});


test('trading partners exclude both group firms and unverified affiliations on mobile and keep old deep links usable',async({page})=>{
  await page.setViewportSize({width:320,height:840});
  await page.goto('/#/partners');
  await expect(page.getByRole('heading',{name:'Trading partners'})).toBeVisible();
  await expect(page.getByText(/No verified external partners are admitted yet/)).toBeVisible();
  await expect(page.getByRole('region',{name:'Findings you can verify'}).getByRole('link')).toHaveCount(0);
  for(const name of ['Tcoag Deutschland GmbH','Diagnostica Stago S.A.S.','SD Innovation','Medigroup Vietnam']){
    await expect(page.getByText(name,{exact:false})).toHaveCount(0);
  }
  await page.goto('/#/partners?q=00801&country=VN&record=partner-tcoag-makes-00801');
  await expect(page).toHaveURL(/organization\?q=00801&country=VN&record=partner-tcoag-makes-00801/);
  await expect(page.getByRole('article',{name:'Tcoag Deutschland GmbH: manufacturing establishment'})).toBeFocused();
  let role=page.getByRole('region',{name:'Documented role and affiliation'});
  await expect(role.getByText('Stago group entity, not an external partner')).toBeVisible();
  await expect(role.getByText('2026-04-29',{exact:true})).toBeVisible();
  await role.getByRole('link',{name:'Tcoag Deutschland GmbH: listed subsidiary'}).click();
  await expect(page.getByRole('heading',{name:'Tcoag Deutschland GmbH: listed subsidiary'})).toBeVisible();
  await page.goBack();
  await expect(role.getByText('2026-04-29',{exact:true})).toBeVisible();
  await page.goto('/#/partners?q=58832&country=VN&record=partner-sd-makes-58832');
  await expect(page).toHaveURL(/evidence\?q=58832&country=VN&record=partner-sd-makes-58832/);
  role=page.getByRole('region',{name:'Documented role and affiliation'});
  await expect(role.getByText(/External affiliation not verified/)).toBeVisible();
  await expect(role.getByText('2026-05-26',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goto('/#/evidence?record=partner-stago-distributes-aggregometer');
  await expect(role.getByText(/SD Innovation S.A.S.: External affiliation not verified/)).toBeVisible();
});

test('organization separates dated acquisitions, mergers, subsidiaries and historical names',async({page})=>{
  await page.goto('/#/organization');
  const section=page.getByRole('region',{name:'Group structure and history'});
  for(const [name,count] of [['Acquisitions',4],['Mergers',1],['Subsidiaries',3],['Historical names',1],['Other group affiliations',4],['Group product roles',2]] as const){
    await expect(section.getByRole('article',{name,exact:true}).getByRole('link')).toHaveCount(count);
  }
  const subs=section.getByRole('article',{name:'Subsidiaries',exact:true});
  await expect(subs.getByText('1985',{exact:true})).toBeVisible();
  await expect(subs.getByText('Date not stated',{exact:true})).toBeVisible();
  await section.getByRole('link',{name:/Stago Instruments absorbed/}).click();
  const merger=page.getByRole('article',{name:/Stago Instruments absorbed/});
  await expect(merger.getByText('2007-04-30',{exact:true})).toBeVisible();
  await expect(merger.getByText(/retroactive effect from January 1, 2007/)).toBeVisible();
  await expect(merger.getByRole('link',{name:/open original source/i})).toHaveAttribute('href',/CETATEXT000036660243$/);
  await page.goBack();
  await section.getByRole('link',{name:/Trinity Biotech’s coagulation-business sale/}).click();
  const sale=page.getByRole('article',{name:/Trinity Biotech’s coagulation-business sale/});
  await expect(sale.getByText('2010-04',{exact:true})).toBeVisible();
  await expect(sale.getByText(/worldwide coagulation-business sale to Diagnostica Stago S.A.S./)).toBeVisible();
  await expect(sale.getByText(/coagulation assets only from Biopool US Inc/)).toBeVisible();
  await expect(sale.getByText(/Form 20-F, Item 10, p\. 49/)).toBeVisible();
  await expect(sale.getByText('Not asserted',{exact:true})).toBeVisible();
});

test('expired device authorization and later filing stay distinct, not an importer of record',async({page})=>{
  await page.goto('/#/evidence?q=Medigroup&record=role-medigroup-authorization-2024');
  const role=page.getByRole('region',{name:'Documented role and affiliation'});
  await expect(role.getByText('2024-10-25',{exact:true})).toBeVisible();
  await expect(role.getByText('2025-12-31 (past term)',{exact:true})).toBeVisible();
  await expect(role.getByText(/External affiliation not verified/)).toBeVisible();
  await page.getByRole('link',{name:/Medigroup Vietnam Co., Ltd.: regulatory submitter/}).click();
  await expect(role.getByText('2026-04-29',{exact:true})).toBeVisible();
  await expect(role.getByText('Not established',{exact:true})).toHaveCount(2);
  await expect(page.getByText(/not a blanket renewal/)).toBeVisible();
});

test('Türkiye history keeps distribution, direct operations and historical subsidiary separate',async({page})=>{
  await page.goto('/#/organization?country=TR');
  const org=page.getByRole('region',{name:'Group structure and history'});
  await expect(org.getByRole('article',{name:'Distribution history'}).getByText('Date not stated')).toBeVisible();
  await expect(org.getByRole('article',{name:'Market operations'}).getByText('2016',{exact:true})).toBeVisible();
  const sub=org.getByRole('article',{name:'Subsidiaries'});
  await sub.getByRole('link',{name:/Albio named as a subsidiary/}).click();
  await expect(page).toHaveURL(/organization\?country=TR&record=org-tr-albio-subsidiary-2017/);
  const detail=page.getByRole('article',{name:/Albio named as a subsidiary/});
  const source=detail.getByRole('region',{name:'Source facts in app'});
  await expect(detail).toBeFocused();
  await expect(detail.getByText('2017-12',{exact:true})).toBeVisible();
  await expect(source.getByText('Document edition, month precision',{exact:true})).toBeVisible();
  await expect(source.getByText('Albio Kimyevi Maddeler İthalat ve Ticaret A.Ş.',{exact:true})).toBeVisible();
  await expect(detail.getByText(/not establish the closing date, legal rename/)).toBeVisible();
  await expect(detail.getByText(/PDF p. 4, Giriş/)).toBeVisible();
  await page.goBack();
  await expect(sub).toBeVisible();
});

test('Saudi notice observations show each entity and combined column without leaving app',async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    outbound.push(route.request().url());return route.abort();
  });
  await page.setViewportSize({width:320,height:840});
  await page.goto('/#/evidence?q=STA+Liatest+D-Di+Plus&country=SA');
  const ledger=page.getByRole('region',{name:'Public evidence records'});
  await expect(ledger.getByRole('link')).toHaveCount(2);
  const details=page.getByRole('region',{name:'Source facts in app'});
  for(const item of [
    {name:/Diagnostic Saudi Arabia Trading Company/,report:'WU2538 / 11',date:'2025-09-14',id:'SA-07-09-25-1038',actor:'Diagnostic Saudi Arabia Trading Company',sha:'5120195c51d3991c28495dfb3d328173bea91766bee681f8902a030998265e79'},
    {name:/Medical Supplies & Services Co/,report:'WU2608 / 2',date:'2026-02-15',id:'SA-09-02-26-1249',actor:'Medical supplies & Services Co.Ltd Mediserv',sha:'c45c2be50d995ef47a3e3a6f5e94764c7418effb474d427a4f8b7532115abd7a'},
  ]){
    await ledger.getByRole('link',{name:item.name}).click();
    for(const value of [item.report,item.date,item.actor,'STA Liatest D-Di Plus','Authorized Representative / Importer','Unverified; not counted as an external partner']){
      await expect(details.getByText(value,{exact:true})).toBeVisible();
    }
    await details.getByText('Show source file fingerprint',{exact:true}).click();
    await expect(details.getByText(item.sha,{exact:true})).toBeVisible();
    await expect(ledger.getByText(/does not split the combined role or establish an exact REF/)).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.goBack();
  }
  await page.locator('.app-more summary').press('Enter');
  await page.getByRole('navigation',{name:'More workspaces',exact:true}).getByRole('link',{name:'Trading partners',exact:true}).click();
  await expect(page.getByText(/No verified external partners are admitted yet/)).toBeVisible();
  await expect(page.getByRole('region',{name:'Findings you can verify'}).getByRole('link')).toHaveCount(0);
  expect(outbound).toEqual([]);
});

test('exact U.S. device identifier opens local evidence and links to the other version without conflating the two',async({page})=>{
  const outbound:string[]=[];
  await page.setViewportSize({width:320,height:780});
  await page.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    outbound.push(route.request().url());return route.abort();
  });
  await page.goto('/#/products?q=87111&country=US&record=gudid-03607450000030');
  const identity=page.getByRole('region',{name:'AccessGUDID device identity'});
  await expect(identity.getByText('03607450000030',{exact:true})).toBeVisible();
  await expect(identity.getByText('V8',{exact:true})).toBeVisible();
  await expect(identity.getByText('87111',{exact:true})).toBeVisible();
  await expect(page.getByText(/not a purchase, a shipment, a manufacturing site/)).toBeVisible();
  const related=page.getByRole('article',{name:'STA Coag Expert® V8'}).getByRole('link',{name:'STA Coag Expert® V7'});
  await related.click();
  await expect(identity.getByText('03607450871111',{exact:true})).toBeVisible();
  await expect(identity.getByText('V7',{exact:true})).toBeVisible();
  await page.goBack();
  await expect(identity.getByText('V8',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(outbound).toEqual([]);
});

test('market and device-identity panels coexist in one release without leaking across scopes',async({page})=>{
  await page.goto('/#/evidence?country=SA&record=evidence-sfda-sa-09-02-26-1249');
  await expect(page.getByRole('region',{name:'Source facts in app'})).toBeVisible();
  await expect(page.getByRole('region',{name:'AccessGUDID device identity'})).toHaveCount(0);
  await page.getByRole('navigation',{name:'Main navigation',exact:true}).getByRole('link',{name:'Product 360',exact:true}).click();
  await expect(page.getByText(/No standalone product records match these filters/)).toBeVisible();
  await page.getByLabel('Evidence jurisdiction').selectOption('US');
  await page.getByLabel('Search published evidence').fill('03607450000030');
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await page.getByRole('region',{name:'Findings you can verify'}).getByRole('link',{name:/STA Coag Expert® V8/}).click();
  await expect(page.getByRole('region',{name:'AccessGUDID device identity'})).toBeVisible();
  await expect(page.getByRole('region',{name:'Source facts in app'})).toHaveCount(0);
});

test('read exact FDA decision and source archive locator in-app at 320px without outbound',async({page})=>{
  const outbound:string[]=[];
  await page.setViewportSize({width:320,height:820});
  await page.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    outbound.push(route.request().url());return route.abort();
  });
  await page.goto('/#/products?country=US&q=K212183');
  await page.getByRole('link',{name:/STA R Max 3, STA Compact Max 3/}).click();
  const record=page.getByRole('region',{name:'FDA decision facts in app'});
  for(const value of ['K212183','2023-06-07','Substantially Equivalent (SESE)','JPA','Diagnostica Stago S.A.S']){
    await expect(record.getByText(value,{exact:true})).toBeVisible();
  }
  await expect(page.getByText(/pmn96cur.txt, record 68441/)).toBeVisible();
  await expect(page.getByText(/not premarket approval \(PMA\)/)).toBeVisible();
  await record.getByText('Show source archive fingerprint',{exact:true}).click();
  await expect(record.getByText('3c2819d5eb34fab0ac349e9816e4dcbc6f1a4b2533aae5d30c484bf358749db7',{exact:true})).toBeVisible();
  await expect(record.getByRole('link',{name:/Open FDA record for K212183/})).toHaveAttribute('href',/ID=K212183$/);
  await expect(page.getByRole('region',{name:'AccessGUDID device identity'})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goBack();
  await expect(record).toHaveCount(0);
  expect(outbound).toEqual([]);
});

test('order-table REF shows exact multi-page source and separate edition without outbound at 320px',async({page,context})=>{
  const attempted:string[]=[];
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='127.0.0.1')return r.continue();attempted.push(u.href);return r.abort();});
  await page.setViewportSize({width:320,height:850});
  await page.goto('/#/products?q=00741');
  const pass=page.getByRole('article',{name:'Catalogue reference 00741'});
  await expect(pass.getByRole('link',{name:/Open catalogue evidence/})).toHaveCount(2);
  await pass.getByRole('link',{name:/2025 · English · North America/}).click();
  const ref=page.getByRole('region',{name:'Facts recorded for this reference'});
  await expect(ref.getByText('STA - Microtainer',{exact:true})).toBeVisible();
  await expect(ref.getByText('PDF page(s) 5, 10, 13',{exact:true})).toBeVisible();
  await expect(page.getByRole('region',{name:'Other parsed references in this file'}).getByRole('link')).toHaveCount(23);
  await expect(page.getByText(/does not establish formulation, current product availability/)).toBeVisible();
  await page.getByRole('link',{name:/STA - Microtainer · REF 00741 · 2024 · English · No region specified/}).click();
  await expect(page).toHaveURL(/record=product-catalogue-order-2024-00741/);
  await expect(page.getByText('Stago US-hosted product catalogue (2024)',{exact:true})).toBeVisible();
  await expect(page.getByRole('region',{name:'File and review details'}).getByText('Not asserted',{exact:true})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/record=product-catalogue-order-2025-00741/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(attempted).toEqual([]);
});
