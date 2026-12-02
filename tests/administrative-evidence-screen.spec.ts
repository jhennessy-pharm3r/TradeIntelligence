import {expect,test,type Locator} from '@playwright/test';

async function choose(screen:Locator,id:string,date='2026-11-27'){
  await screen.getByRole('combobox',{name:'Evidence topic',exact:true}).selectOption(id);
  await screen.getByRole('combobox',{name:'Jurisdiction',exact:true}).selectOption('US');
  await screen.getByRole('combobox',{name:'Scenario scope',exact:true}).selectOption('hypothetical-ordinary-nonhazardous-device');
  await screen.getByLabel('Scenario date',{exact:true}).fill(date);
}

test('scope is separate from Stago filters and preserves older FDA scenario',async({page})=>{
  await page.goto('/#/regulation?q=00801&country=US');
  const screen=page.getByRole('region',{name:'What does the evidence establish?'});
  await expect(page.getByRole('region',{name:'FDA device role screening'})).toBeVisible();
  await expect(screen.getByRole('combobox',{name:'Evidence topic',exact:true})).toBeHidden();
  await screen.getByText('Open the administrative evidence screen',{exact:true}).click();
  for(const field of ['Evidence topic','Scenario date','Jurisdiction','Scenario scope'])await expect(field==='Scenario date' ? screen.getByLabel(field,{exact:true}) : screen.getByRole('combobox',{name:field,exact:true})).toHaveValue('');
  await screen.getByRole('button',{name:'Review evidence gaps'}).click();
  await expect(screen.getByRole('heading',{name:'Scenario not assessed'})).toBeVisible();
  await expect(screen.getByRole('list',{name:'Selected evidence checks'})).toHaveCount(0);
  await expect(page).toHaveURL(/#\/regulation\?q=00801&country=US$/);
});

test('FDA references explain registration versus approval and hide stale results on topic or fact change',async({page})=>{
  await page.goto('/#/regulation');
  const screen=page.getByRole('region',{name:'What does the evidence establish?'});
  await screen.getByText('Open the administrative evidence screen',{exact:true}).click();
  await choose(screen,'fda-registration');
  const registry=screen.getByRole('combobox',{name:'Separate establishment registration record',exact:true});
  const claim=screen.getByRole('combobox',{name:'Separate source for the hypothetical product-approval claim',exact:true});
  await registry.selectOption('reported-present');
  await claim.selectOption('different-record');
  const submit=screen.getByRole('button',{name:'Review evidence gaps'});
  await submit.click();
  await expect(screen.getByRole('heading',{name:'Evidence is incomplete'})).toBeVisible();
  await expect(screen.getByText('Establishment registration or an assigned registration number does not denote approval of the establishment or its products.',{exact:true})).toBeVisible();
  await expect(screen.getByRole('link',{name:/21 CFR § 807.39/}).first()).toHaveAttribute('href',/\/on\/2026-11-27\/.*section-807.39$/);
  await claim.selectOption('reported-present');
  await expect(screen.getByRole('list',{name:'Selected evidence checks'})).toHaveCount(0);
  await submit.click();
  await expect(screen.getByRole('heading',{name:'Selected evidence reported available'})).toBeVisible();
  await screen.getByRole('combobox',{name:'Evidence topic',exact:true}).selectOption('fda-udi');
  await expect(screen.getByLabel('Scenario date',{exact:true})).toHaveValue('');
  await expect(screen.getByRole('combobox',{name:'Device identifier in the matching AccessGUDID record',exact:true})).toHaveValue('unknown');
  await expect(screen.getByRole('list',{name:'Selected evidence checks'})).toHaveCount(0);
});

test('mobile CBP screen separates conflicts, different records and unknowns with no external runtime requests',async({page,baseURL})=>{
  await page.setViewportSize({width:320,height:780});
  const remote:string[]=[];
  const localOrigin=new URL(baseURL!).origin;
  page.on('request',r=>{if(new URL(r.url()).origin!==localOrigin)remote.push(r.url());});
  await page.goto('/#/regulation');
  const screen=page.getByRole('region',{name:'What does the evidence establish?'});
  await screen.getByText('Open the administrative evidence screen',{exact:true}).click();
  await choose(screen,'cbp-invoice');
  await screen.getByRole('combobox',{name:'Commercial-invoice item description',exact:true}).selectOption('different-record');
  await screen.getByRole('combobox',{name:'Country of origin as declared on the invoice',exact:true}).selectOption('conflicting');
  await screen.getByRole('button',{name:'Review evidence gaps'}).click();
  await expect(screen.getByRole('heading',{name:'Resolve conflicting evidence'})).toBeVisible();
  const checks=screen.getByRole('list',{name:'Selected evidence checks'});
  await expect(checks.getByText('Commercial-invoice item description: Only a different kind of record is available',{exact:true})).toBeVisible();
  await expect(checks.getByText('Invoice quantity and the stated unit: Missing / unknown',{exact:true})).toBeVisible();
  await expect(checks.getByText('Country of origin as declared on the invoice: Records conflict',{exact:true})).toBeVisible();
  await expect(checks.getByText('§ 141.86(a)(10)',{exact:false})).toBeVisible();
  await screen.getByText('Topics reserved for specialist review',{exact:true}).click();
  await expect(screen.getByText(/: Not assessed$/)).toHaveCount(7);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(remote).toEqual([]);
});

test('exact date provenance and actual hardware context stay separate across offline Back',async({page,context,baseURL})=>{
  const errors:string[]=[];
  const external:string[]=[];
  const local=new URL(baseURL!).origin;
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(new URL(r.url()).origin!==local)external.push(r.url());});
  const productUrl='#/products?country=VN&at-hardware-materials-f-ref=%2239430%22';
  await page.goto('/'+productUrl);
  const material=page.locator('[data-hardware-material-register]');
  await expect(material.getByRole('heading',{name:'Documented hardware materials'})).toBeVisible();
  const next=material.getByRole('link',{name:'Read the U.S. administrative evidence checklist'});
  await expect(next).toHaveAttribute('href','#/regulation?country=US');
  await context.setOffline(true);
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/regulation\?country=US$/);
  const screen=page.getByRole('region',{name:'What does the evidence establish?'});
  const toggle=screen.getByText('Open the administrative evidence screen',{exact:true});
  await toggle.focus();
  await page.keyboard.press('Enter');
  const topic=screen.getByRole('combobox',{name:'Evidence topic',exact:true});
  await expect(topic).toHaveValue('');
  await expect(screen.getByLabel('Scenario date',{exact:true})).toHaveValue('');
  await expect(screen.getByRole('combobox',{name:'Jurisdiction',exact:true})).toHaveValue('');
  const run=screen.getByRole('button',{name:'Review evidence gaps'});
  await choose(screen,'fda-registration','2025-04-01');
  await run.click();
  await expect(screen.getByRole('heading',{name:'Evidence is incomplete'})).toBeVisible();
  await expect(screen.getByText(/Matched text on.*2025-04-01/)).toBeVisible();
  const audit=screen.getByText('Audit this source version',{exact:true});
  await audit.focus();
  await page.keyboard.press('Space');
  await expect(screen.getByRole('link',{name:'GovInfo annual edition (new tab)'})).toHaveAttribute('href',/CFR-2025-title21-vol8-sec807-39\.html$/);
  await expect(screen.getByRole('link',{name:'Dated eCFR original XML (new tab)'})).toHaveAttribute('href',/full\/2025-04-01\/title-21\.xml\?section=807\.39$/);
  const finalRule=screen.getByRole('link',{name:'Federal Register original (new tab)'});
  await expect(finalRule).toBeVisible();
  await expect(finalRule).toHaveAttribute('href',/#page=194$/);
  const issuance=finalRule.locator('..');
  await expect(issuance.locator('time[datetime="1977-08-23"]')).toHaveText('1977-08-23');
  await expect(issuance.locator('time[datetime="1977-09-22"]')).toHaveText('1977-09-22');
  await expect(issuance).toContainText('not a verified effective interval');
  await expect(screen.getByText(/FDA context only, not used to date the selected rule text/)).toBeVisible();
  await choose(screen,'cbp-invoice','2026-11-30');
  await screen.getByRole('combobox',{name:'Country of origin as declared on the invoice',exact:true}).selectOption('conflicting');
  await run.click();
  await expect(screen.getByRole('heading',{name:'Resolve conflicting evidence'})).toBeVisible();
  await expect(screen.getByRole('link',{name:/19 CFR § 141.86/}).first()).toHaveAttribute('href',/\/on\/2026-11-30\//);
  await expect(screen.getByRole('link',{name:'GovInfo annual edition (new tab)'})).toHaveCount(0);
  for(const date of ['2026-11-29','2026-12-01']){
    await screen.getByLabel('Scenario date',{exact:true}).fill(date);
    await expect(screen.getByRole('list',{name:'Selected evidence checks'})).toHaveCount(0);
    await run.click();
    await expect(screen.getByRole('heading',{name:'Scenario not assessed'})).toBeVisible();
    await expect(screen.getByRole('list',{name:'Selected evidence checks'})).toHaveCount(0);
    await expect(screen.getByText('Audit this source version',{exact:true})).toHaveCount(0);
  }
  await page.goBack();
  expect(new URL(page.url()).hash).toEqual(productUrl);
  await expect(next).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});
