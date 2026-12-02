import {expect,test} from '@playwright/test';

test('exact Tcoag CRO supporting detail is readable at 320px offline, with dates and keyboard Back',async({page,context})=>{
  const outbound:string[]=[];
  const local:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1'){local.push(u.pathname);return r.continue();}
    outbound.push(u.href);return r.abort();
  });
  await page.setViewportSize({width:320,height:860});
  await page.goto('/#/organization?q=Tcoag&country=IE');
  const ledger=page.getByRole('region',{name:'Findings you can verify'});
  const opener=ledger.getByRole('link',{name:/Tcoag Ireland Limited: group company formed/});
  await expect(opener).toHaveCount(1);
  await opener.focus();
  await opener.press('Enter');
  await expect(page).toHaveURL(/record=org-tcoag-ie$/);
  const detail=page.getByRole('article',{name:'Tcoag Ireland Limited: group company formed'});
  await expect(detail).toBeFocused();
  const cro=detail.getByRole('region',{name:'Irish CRO: company name history'});
  const gazette=cro.getByRole('region',{name:'CRO Gazette name registration'});
  const register=cro.getByRole('region',{name:'CRO Company Records extract'});
  await expect(cro).toContainText('company number 482053');
  await expect(gazette).toContainText('DSB HEMOSTASIS LIMITED');
  await expect(gazette).toContainText('TCOAG IRELAND LIMITED');
  await expect(gazette).toContainText('Name change registered23/04/2010');
  await expect(gazette).toContainText('Gazette issue date2010-04-30');
  await expect(gazette).toContainText('2010-04-23 to 2010-04-29');
  await expect(gazette).toContainText('Physical PDF page 3, printed page 3; registration of change of name, right-hand table, row 1.');
  await expect(register).toContainText('Company registration date field2010-03-15');
  await expect(register).toContainText('Name-effective date field2010-04-23');
  await expect(register).toContainText('companies.csv, record 678,546 including header.');
  await expect(cro).toContainText('not a new company or transaction finding');
  await expect(cro).toContainText('Neither source verifies current company or licensing status, parentage, a site or FEI, operations, or current ties.');
  await expect(cro).toContainText('does not date or establish a link to the separate Trinity business-assets transaction');
  await expect(cro).toContainText('Register metadata only:');
  await expect(cro).toContainText('This licence is not asserted for the Gazette.');
  const audit=cro.getByText('Audit the Gazette and register sources',{exact:true});
  await audit.focus();
  await audit.press('Enter');
  await expect(cro.getByRole('link',{name:'Open original Gazette, page 3 (new tab)'})).toHaveAttribute('href',/CN_30APR10_E\.pdf\.pdf#page=3$/);
  await expect(cro.getByRole('link',{name:'Open the CRO Company Records catalogue (new tab)'})).toHaveAttribute('href','https://opendata.cro.ie/dataset/companies');
  await expect(cro).toContainText('2026-11-17 04:12:34 (no time zone stated; not a company date)');
  await expect(cro).toContainText('2026-12-02 UTC');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goBack();
  await expect(page).toHaveURL(/#\/organization\?q=Tcoag&country=IE$/);
  await expect(opener).toBeFocused();
  await expect(cro).toHaveCount(0);

  expect(outbound).toEqual([]);
  expect(local.some(x=>/\.(pdf|zip|csv)$|runtime\.json|opendata/.test(x))).toBeFalsy();
  const bundle=local.find(x=>x.startsWith('/assets/')&&x.endsWith('.js'));
  expect(bundle).toBeTruthy();
  const text=await (await page.request.get(bundle!)).text();
  expect(text).toContain('93a2c54cdd2556c33fb1b24bd629320f6b87d5bb4095afd5bdf40dfa236a2522');
  expect(text).not.toMatch(/%PDF-|otherNumberNameOnlyControls|970d714bab63ad3ebf1e210edd44976c1ec4c98810ae010b48961221c34c4ee5|company_address_1/);
});

test('CRO name registration never attaches to the Trinity disclosure, FDA facility, or Evidence route',async({page})=>{
  const cro=page.getByRole('region',{name:'Irish CRO: company name history'});
  await page.goto('/#/organization?record=org-trinity-coagulation-assets');
  await expect(page.getByRole('article',{name:'Trinity Biotech’s coagulation-business sale'})).toBeVisible();
  await expect(cro).toHaveCount(0);
  await page.goto('/#/organization?country=US&record=fda-facility-3008386529');
  await expect(page.getByRole('region',{name:'FDA facility address records'})).toBeVisible();
  await expect(cro).toHaveCount(0);
  await page.goto('/#/evidence?q=Tcoag&country=IE&record=org-tcoag-ie');
  await expect(page.getByRole('article',{name:'Tcoag Ireland Limited: group company formed'})).toBeVisible();
  await expect(cro).toHaveCount(0);
  await page.goto('/#/organization?q=does-not-match&country=IE&record=org-tcoag-ie');
  await expect(page.getByText('This evidence record is unavailable in the current view.')).toBeVisible();
  await expect(cro).toHaveCount(0);
});
