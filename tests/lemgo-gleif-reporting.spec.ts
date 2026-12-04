import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

const title='GLEIF: Lemgo legal identity and reporting exceptions';
const claim='Tcoag Deutschland GmbH: listed subsidiary';
const lei='391200R1EWRCWR115356';
const identityHash='d0372b44b81a5279d4817d4f059002bf4ace2fd05f2e387f9d5f21a8ed82049b';

for(const width of [320,1440])test(`Lemgo legal identity and both reporting exceptions stay readable offline at ${width}px`,async({page,context},info)=>{
  const outbound:string[]=[];
  const local:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1'){local.push(u.pathname);return r.continue();}
    outbound.push(u.href);return r.abort();
  });
  await page.setViewportSize({width,height:860});
  await page.goto('/#/organization?q=Tcoag&country=DE');
  const ledger=page.getByRole('region',{name:'Findings you can verify'});
  const opener=ledger.getByRole('link',{name:new RegExp(claim)});
  await expect(opener).toHaveCount(1);
  await context.setOffline(true);
  await opener.focus();
  await opener.press('Enter');
  await expect(page).toHaveURL(/record=org-tcoag-de$/);
  const detail=page.getByRole('article',{name:claim});
  await expect(detail).toBeFocused();
  const gleif=detail.getByRole('region',{name:title});
  await expect(gleif).toContainText('2026-12-04 UTC');
  await expect(gleif).toContainText('The capture date is not a German registration date or a date of ownership.');
  const key=gleif.getByRole('region',{name:'Legal identity as reported by GLEIF'});
  await expect(key).toContainText('Tcoag Deutschland GmbH');
  await expect(key).toContainText(lei);
  await expect(key).toContainText('HRB 5903');
  await expect(key).toContainText('Amtsgericht Lemgo (RA000288)');
  await expect(key).toContainText('not an independent German court extract');
  const reporting=gleif.getByRole('region',{name:'Accounting-consolidation reporting'});
  await expect(reporting.getByText('Direct accounting-consolidation parent',{exact:true})).toBeVisible();
  await expect(reporting.getByText('Ultimate accounting-consolidation parent',{exact:true})).toBeVisible();
  await expect(reporting.getByText('NO_KNOWN_PERSON',{exact:true})).toHaveCount(2);
  await expect(reporting).toContainText('No named parent or validity interval was supplied in either exception.');
  await expect(reporting).toContainText('does not establish that there is no parent');
  await expect(gleif).toContainText('This supporting record is separate from the company directory listing. It does not establish a site or operations.');
  await expect(gleif).not.toContainText(/Lehbrinksweg|482053|HRB 65801|ACTIVE|ISSUED|2023-07-20|2026-05-26/);
  const audit=gleif.getByText('Audit the GLEIF records',{exact:true});
  await audit.focus();
  await audit.press('Enter');
  await expect(gleif).toContainText(identityHash);
  await expect(gleif).toContainText('a2a7d4777eca5384a1eb720db19a4b4415748fbae9df99d3484445451bf5e408');
  await expect(gleif).toContainText('13a76833bb3a8134615aa1fb0931db67d1b7b48decbc0842077807366849e403');
  await expect(gleif.getByRole('link',{name:'Open the official GLEIF identity record (new tab)'})).toHaveAttribute('href','https://api.gleif.org/api/v1/lei-records/'+lei);
  await expect(gleif.getByRole('link',{name:'CC0 1.0'})).toHaveAttribute('href','https://creativecommons.org/publicdomain/zero/1.0/');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await gleif.screenshot({path:info.outputPath(`lemgo-gleif-${width}.png`)});
  await page.goBack();
  await expect(page).toHaveURL('/#/organization?q=Tcoag&country=DE');
  await expect(opener).toBeFocused();
  await expect(gleif).toHaveCount(0);
  await page.goForward();
  await expect(gleif).toBeVisible();
  expect(outbound).toEqual([]);
  expect(local.some(path=>/gleif|runtime\.json|\.pdf$|\.csv$/i.test(path))).toBeFalsy();
});

test('Lemgo context only follows the matching organization detail and never enters evidence downloads',async({page})=>{
  const gleif=page.getByRole('region',{name:title});
  await page.goto('/#/organization?record=org-tcoag-de');
  await expect(gleif).toBeVisible();
  for(const scope of [
    '/organization?country=IE&record=org-tcoag-de',
    '/organization?q=does-not-match&country=DE&record=org-tcoag-de',
    '/organization?country=DE&record=stago-lemgo-site',
    '/organization?country=US&record=fda-facility-3003943960',
    '/organization?country=IE&record=org-tcoag-ie',
    '/organization?q='+lei+'&country=DE',
    '/organization?q=HRB%205903&country=DE',
    '/organization?record=partner-tcoag-makes-00801',
    '/products?record=org-tcoag-de',
    '/evidence?country=DE&record=org-tcoag-de',
  ]){
    await page.evaluate(s=>{location.hash=s;},scope);
    await expect(page).toHaveURL('/#'+scope);
    await expect(gleif).toHaveCount(0);
  }
  await expect(page.getByRole('article',{name:claim})).toBeVisible();
  const exporter=page.getByRole('region',{name:'Download evidence in view'});
  for(const format of ['JSON','CSV']){
    const [download]=await Promise.all([page.waitForEvent('download'),exporter.getByRole('button',{name:'Download '+format}).press('Enter')]);
    const text=readFileSync(await download.path(),'utf8');
    expect(text).toContain('org-tcoag-de');
    expect(text).not.toMatch(/391200R1EWRCWR115356|HRB 5903|NO_KNOWN_PERSON/);
    expect(text).not.toContain(identityHash);
  }
  const bundle=await (await page.request.get('/')).text();
  const entry=bundle.match(/src="\.?\/(assets\/index-[^"]+\.js)"/)?.[1];
  expect(entry).toBeTruthy();
  const code=await (await page.request.get('/'+entry)).text();
  expect(code).toContain(identityHash);
  expect(code).not.toMatch(/registeredMunicipalityAsReported|parentNamesOrOwnershipResolved|excludedPeerKey|german-accounts|direct-parent-reporting-exception\.json/);
});
