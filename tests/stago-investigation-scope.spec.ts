import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';
test.setTimeout(18_000);

const company='documented:org-tcoag-de';
const product='catalogue-ref:stago:00801';
const wrongProduct='catalogue-ref:stago:58832';
const bovine='historical-observation:anti-xa-factor';

for(const width of [320,1440]){
  test(`shared company and product selection reaches exact Network and Evidence records and restores on Back at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto('/#/overview');
    const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
    const selectCompany=page.getByRole('combobox',{name:'Company',exact:true});
    const selectProduct=page.getByRole('combobox',{name:'Product',exact:true});
    await selectCompany.selectOption(company);
    await selectProduct.selectOption(product);
    const overview=page.getByRole('region',{name:'Global relationship network',exact:true});
    await expect(overview.getByText('1 evidence node')).toBeVisible();
    await expect(overview.getByText('0 documented links')).toBeVisible();
    await expect(page.getByRole('region',{name:'Executive decision KPIs'})).toHaveCount(0);
    await expect(page.getByText('Separate location context.',{exact:true})).toBeVisible();
    const overviewHash=new URL(page.url()).hash;
    expect(new URLSearchParams(overviewHash.split('?')[1]).get('stago-product')).toBe(product);

    await nav.getByRole('link',{name:'Global network',exact:true}).press('Enter');
    const network=page.getByRole('region',{name:'Explore the Stago evidence network',exact:true});
    await expect(network.getByText('1 evidence node')).toBeVisible();
    await expect(network.getByRole('table',{name:'Records in this group'}).getByRole('row')).toHaveCount(2);
    await expect(network.getByRole('table',{name:'Records in this group'})).toContainText('Tcoag Deutschland GmbH');
    const networkHash=new URL(page.url()).hash;
    expect(new URLSearchParams(networkHash.split('?')[1]).get('stago-company')).toBe(company);
    await expect(selectCompany).toHaveValue(company);
    await expect(selectProduct).toHaveValue(product);
    const sourceOpener=network.getByRole('link',{name:/Open source reader for Tcoag Deutschland GmbH/}).first();
    await sourceOpener.press('Enter');
    await expect(page.getByRole('article',{name:'Tcoag Deutschland GmbH: manufacturing establishment'})).toBeFocused();
    expect(new URL(page.url()).hash).not.toContain('stago-company');
    await page.goBack();
    await expect(page).toHaveURL(url=>url.hash===networkHash);
    await expect(sourceOpener).toBeFocused();

    await nav.getByRole('link',{name:'Evidence & coverage',exact:true}).press('Enter');
    const findings=page.getByRole('region',{name:'Public evidence records',exact:true});
    await expect(findings.getByRole('link')).toHaveCount(1);
    const exact=findings.getByRole('link',{name:/Tcoag Deutschland GmbH/});
    const exportPanel=page.getByRole('region',{name:'Download evidence in view'});
    await expect(exportPanel.getByRole('status')).toHaveText('1 finding available to download.');
    if(width===1440){
      const saved=page.waitForEvent('download');
      await exportPanel.getByRole('button',{name:'Download JSON',exact:true}).click();
      const data=JSON.parse(await readFile(await (await saved).path(),'utf8'));
      expect(data.row_count).toBe(1);
      expect(data.rows[0].claim_id).toBe('partner-tcoag-makes-00801');
      expect(data.rows[0].evidence_route).not.toContain('stago-company');
    }
    const evidenceHash=new URL(page.url()).hash;
    await exact.press('Enter');
    await expect(page.getByRole('article',{name:'Tcoag Deutschland GmbH: manufacturing establishment'})).toBeFocused();
    expect(new URLSearchParams(new URL(page.url()).hash.split('?')[1]).get('stago-company')).toBe(company);
    await page.goBack();
    await expect(exact).toBeFocused();
    await expect(page).toHaveURL(url=>url.hash===evidenceHash);
    await page.goBack();
    await expect(page).toHaveURL(url=>url.hash===networkHash);
    await expect(selectCompany).toHaveValue(company);
    await expect(network.getByText('1 evidence node')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(url=>url.hash===overviewHash);
    await expect(selectProduct).toHaveValue(product);

    await selectProduct.selectOption(wrongProduct);
    await expect(page.getByRole('region',{name:'Current investigation selection'})).toContainText('no exact shared record');
    await expect(overview.getByText('0 evidence nodes')).toBeVisible();
    await expect(page.getByRole('region',{name:'Findings you can verify'}).getByRole('link')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  });
}

test('historical material selection stays exact across Product 360 and Regulatory Exposure; research remains isolated',async({page})=>{
  await page.goto('/#/overview');
  await page.getByRole('combobox',{name:'Material',exact:true}).selectOption(bovine);
  const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
  await nav.getByRole('link',{name:'Product 360',exact:true}).press('Enter');
  await expect(page.getByRole('navigation',{name:'Browse the product tree'})).toContainText('Historical FDA reagent reviews');
  const materials=page.getByRole('region',{name:'Material evidence in this investigation'});
  const source=materials.getByRole('link',{name:/Bovine factor Xa.*K111822/});
  await expect(source).toHaveAttribute('href','#/products?q=K111822&country=US&reagent-evidence=anti-xa-factor');
  const productHash=new URL(page.url()).hash;
  await source.press('Enter');
  await expect(page.getByRole('heading',{name:'Historical reagent observation · K111822',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'Read exact FDA review page (new tab)',exact:true})).toHaveAttribute('href',/K111822\.pdf#page=2$/);
  await page.goBack();
  await expect(page).toHaveURL(url=>url.hash===productHash);
  await expect(page.getByRole('combobox',{name:'Material',exact:true})).toHaveValue(bovine);
  await expect(materials.getByRole('link')).toHaveCount(1);
  await expect(source).toBeFocused();
  const regulation=nav.getByRole('link',{name:'Regulatory exposure',exact:true});
  await regulation.press('Enter');
  await expect(regulation).toHaveAttribute('aria-current','page');
  await expect(page).toHaveURL(url=>url.hash.startsWith('#/regulation?'));
  // Product 360 renders an identically named link; require the actual
  // Regulatory landmark before pressing Enter or asserting restored focus.
  const regulatorySource=page.getByRole('region',{name:'Regulatory exposure overview',exact:true})
    .getByRole('region',{name:'Material evidence in this investigation',exact:true})
    .getByRole('link',{name:/Bovine factor Xa.*K111822/});
  await expect(regulatorySource).toHaveAttribute('href','#/products?q=K111822&country=US&reagent-evidence=anti-xa-factor');
  const regulatorySelection=new URL(page.url()).hash;
  await regulatorySource.press('Enter');
  await expect(page.getByRole('heading',{name:'Historical reagent observation · K111822',exact:true})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(url=>url.hash===regulatorySelection);
  await expect(regulatorySource).toBeFocused();
  await expect(page.getByRole('combobox',{name:'Material',exact:true})).toHaveValue(bovine);
  const assessment=page.getByRole('combobox',{name:'Assessment jurisdiction (research only)',exact:true});
  await assessment.selectOption('CA');
  await expect(assessment).toHaveValue('CA');
  await expect(page.getByRole('region',{name:'Research leads for Canada',exact:true})).toContainText('Applicability not assessed');
  await expect(page.getByRole('combobox',{name:'Material',exact:true})).toHaveValue(bovine);
  const independent=page.getByRole('link',{name:'Material exposure assessment',exact:true}).first();
  await expect(independent).not.toHaveAttribute('href',/stago-material/);
  const regulatoryHash=new URL(page.url()).hash;
  await independent.press('Enter');
  await expect(page).toHaveURL(url=>url.hash==='#/material-assessment');
  await expect(page.getByRole('combobox',{name:'Material',exact:true})).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(url=>url.hash===regulatoryHash);
  await expect(page.getByRole('combobox',{name:'Material',exact:true})).toHaveValue(bovine);
  await nav.getByRole('link',{name:'Global atlas',exact:true}).press('Enter');
  await expect(page.getByRole('combobox',{name:'Material',exact:true})).toHaveValue(bovine);
  await expect(page.getByText('Separate location context.',{exact:true})).toBeVisible();
  await expect(page.getByRole('region',{name:'Global evidence atlas',exact:true})).toBeVisible();
});

test('malformed or unknown exact investigation selectors cannot widen, and reset is explicit',async({page})=>{
  for(const [hash,message,reset] of [
    ['#/overview?stago-product=missing-record','No records are shown','Reset investigation selection'],
    ['#/products?stago-product=first&stago-product=second','No records are shown','Reset investigation selection'],
    ['#/global-network?stago-product=first&STAGO-MATERIAL=private-marker','No network records are shown','Reset network filters'],
    ['#/global-network?stago-company=missing-record','No records are shown','Reset investigation selection'],
  ]){
    await page.goto('/'+hash);
    const alert=page.getByRole('alert');
    await expect(alert).toContainText(message);
    await expect(alert).not.toContainText(/private-marker|missing-record/);
    await expect(page.getByRole('navigation',{name:'Main navigation',exact:true}).getByRole('link',{name:'Product 360',exact:true})).not.toHaveAttribute('href',/^#\/products$/);
    await expect(page.getByRole('region',{name:'Explore the Stago evidence network',exact:true})).toHaveCount(0);
    await expect(page.getByRole('region',{name:'Published findings',exact:true})).toHaveCount(0);
    await alert.getByRole('link',{name:reset,exact:true}).press('Enter');
    await expect(page.getByRole('combobox',{name:'Company',exact:true})).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(new URL(page.url()).hash).not.toContain('stago-');
  }
});

for(const width of [320,1440])test('shared material selection leaves exact separate Atlas state intact at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  const route='/#/organization?country=US&geo=DE&at-atlas-layer=mapped-business-address&at-atlas-view=workspace&at-atlas-address=fda-facility-3003943960';
  await page.goto(route);
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const layer=atlas.getByLabel('Evidence layer',{exact:true});
  const material=page.getByRole('combobox',{name:'Material',exact:true});
  await expect(layer).toHaveValue('mapped-business-address');
  await material.selectOption(bovine);
  await expect(page).toHaveURL(url=>{
    const [path,raw]=url.hash.split('?',2),q=new URLSearchParams(raw);
    return path==='#/organization'&&q.get('geo')==='DE'&&q.get('country')==='US'&&q.get('at-atlas-layer')==='mapped-business-address'
      &&q.get('at-atlas-view')==='workspace'&&q.get('at-atlas-address')==='fda-facility-3003943960'&&q.get('stago-material')===bovine;
  });
  await expect(layer).toHaveValue('mapped-business-address');
  await expect(page.getByText('Separate location context.',{exact:true})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(route);
  await expect(layer).toHaveValue('mapped-business-address');
  await expect(material).toHaveValue('');
});

test('an unrelated material change does not resolve conflicting dedicated Atlas layer values',async({page})=>{
  await page.goto('/#/organization?geo=DE&at-atlas-view=workspace&at-atlas-layer=mapped-business-address&at-atlas-layer=filed-address');
  const material=page.getByRole('combobox',{name:'Material',exact:true});
  await material.selectOption(bovine);
  await expect(page).toHaveURL(url=>{
    const p=new URLSearchParams(url.hash.split('?')[1]);
    return p.getAll('at-atlas-layer').join(',')==='mapped-business-address,filed-address'&&p.get('stago-material')===bovine;
  });
});

test('secondary registers and exact source readers retain scope without listing unrelated global filter options',async({page})=>{
  await page.goto('/#/partners');
  await expect(page.getByRole('heading',{name:'Trading partners'})).toBeVisible();
  await expect(page.getByRole('combobox',{name:'Company',exact:true})).toHaveCount(0);
  await expect(page.getByText('Tcoag Deutschland GmbH')).toHaveCount(0);
  await page.goto('/#/organization?country=US&record=fda-facility-3003943960');
  await expect(page.getByRole('combobox',{name:'Product',exact:true})).toHaveCount(0);
  await expect(page.getByRole('region',{name:'FDA facility address records',exact:true})).toBeVisible();
  await page.goto('/#/overview?stago-company=documented%3Aorg-tcoag-de&stago-product=catalogue-ref%3Astago%3A00801');
  await page.getByRole('navigation',{name:'Main navigation',exact:true}).getByRole('link',{name:'Evidence & coverage',exact:true}).press('Enter');
  const findings=page.getByRole('region',{name:'Public evidence records',exact:true});
  const opener=findings.getByRole('link',{name:/Tcoag Deutschland GmbH/});
  await opener.press('Enter');
  await expect(page.getByRole('combobox',{name:'Company',exact:true})).toHaveCount(0);
  const scope=page.getByRole('region',{name:'Current investigation selection'});
  await expect(scope).toContainText('Tcoag Deutschland GmbH');
  await expect(scope.getByRole('link',{name:'Clear investigation selection'})).toBeVisible();
  await page.goBack();
  await expect(opener).toBeFocused();
  await expect(page.getByRole('combobox',{name:'Company',exact:true})).toHaveValue(company);
});


for(const width of [320,1440])test('shared application selection preserves additional-code evidence, exact listing reader and Back at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/products?q=K061803&country=US&stago-product=application%3AK061803');
 const selection=page.getByRole('combobox',{name:'Product',exact:true});
 await expect(selection).toHaveValue('application:K061803');
 const dossier=page.getByRole('article',{name:'FDA application dossier K061803',exact:true});
 const links=dossier.locator('.portfolio-connections li').filter({has:page.getByText('FDA-declared subsequent product code',{exact:true})});
 await expect(links).toHaveCount(2);
 const listing=links.filter({hasText:'registration-index-0057'});
 await listing.getByText('Original FDA source details',{exact:true}).press('Enter');
 await expect(listing.getByRole('link',{name:'Open original FDA detail for K061803 (new tab)',exact:true})).toBeVisible();
 const original=new URL(page.url()).hash;
 await listing.getByRole('link',{name:'Open FDA listing combination',exact:true}).press('Enter');
 const register=page.getByRole('region',{name:'FDA registration and listing directory'});
 await expect(register.locator('[data-analytical-row]')).toHaveCount(1);
 await expect(register.locator('[data-analytical-row="registration-index-0057"]')).toBeVisible();
 await page.goBack();await expect(page).toHaveURL(url=>url.hash===original);
 await expect(selection).toHaveValue('application:K061803');await expect(links).toHaveCount(2);
 await page.getByRole('navigation',{name:'Main navigation',exact:true}).getByRole('link',{name:'Global network',exact:true}).press('Enter');
 await expect(selection).toHaveValue('application:K061803');
 const network=page.getByRole('region',{name:'Explore the Stago evidence network',exact:true});
 await network.getByRole('combobox',{name:'Connection layer',exact:true}).selectOption('listing-application-subsequent-code');
 await expect(network).toContainText('2 documented links in this layer');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});


test('international product identifiers remain exact in selectors and regulatory workspace actions',async({page})=>{
 for(const product of ['register:canada:63771/240324','register:taiwan:衛署醫器輸字第020970號']){
   await page.goto('/#/global-network');
   const select=page.getByRole('combobox',{name:'Product',exact:true});
   await select.selectOption(product);
   await expect(select).toHaveValue(product);
   await expect(page).toHaveURL(url=>new URLSearchParams(url.hash.split('?')[1]).get('stago-product')===product);
   const link=page.getByRole('region',{name:'Explore the Stago evidence network',exact:true}).getByRole('link',{name:'Investigate regulatory exposure',exact:true});
   await link.press('Enter');
   await expect(select).toHaveValue(product);
   await expect(page).toHaveURL(url=>url.hash.startsWith('#/regulation?')&&new URLSearchParams(url.hash.split('?')[1]).get('stago-product')===product);
   await page.goBack();await expect(select).toHaveValue(product);
 }
 await page.goto('/#/overview?stago-material='+encodeURIComponent(bovine));
 await page.getByRole('region',{name:'Global relationship network',exact:true}).getByRole('link',{name:'Investigate regulatory exposure',exact:true}).press('Enter');
 await expect(page.getByRole('combobox',{name:'Material',exact:true})).toHaveValue(bovine);
});


test('same-review reagent families do not imply an exact material connection',async({page})=>{
 await page.goto('/#/global-network');
 const product=page.getByRole('combobox',{name:'Product',exact:true});
 const other=product.locator('option').filter({hasText:/STA Multi Hep Calibrator.*historical family/});
 const value=await other.getAttribute('value');expect(value).toBeTruthy();
 await product.selectOption(value!);
 await page.getByRole('combobox',{name:'Material',exact:true}).selectOption(bovine);
 await expect(page.getByRole('region',{name:'Current investigation selection'})).toContainText('no exact shared record');
 await expect(page.getByRole('region',{name:'Explore the Stago evidence network',exact:true})).toContainText('0 evidence nodes');
 await expect(page.getByRole('region',{name:'Explore the Stago evidence network',exact:true})).toContainText('0 documented links');
});
