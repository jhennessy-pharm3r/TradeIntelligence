import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';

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

const filingRows=[
  ['2022','SR1988935','2022-12-31','2023-09-29','2023-11-07'],
  ['2023','SR4077403','2023-12-31','2024-09-30','2024-11-25'],
  ['2024','SR6906339','2024-12-31','2025-09-30','2025-10-10'],
] as const;

for(const width of [320,1440])test(`Irish CRO filing dates and audit are keyboard accessible offline at ${width}px`,async({page,context},info)=>{
  const outbound:string[]=[],local:string[]=[],errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await context.route('**/*',request=>{
    const url=new URL(request.request().url());
    if(url.hostname==='127.0.0.1'){local.push(url.pathname);return request.continue();}
    outbound.push(url.href);return request.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/organization?q=Tcoag&country=IE');
  const ledger=page.getByRole('region',{name:'Findings you can verify'});
  const opener=ledger.getByRole('link',{name:/Tcoag Ireland Limited: group company formed/});
  await expect(opener).toHaveCount(1);
  const before=page.url(), requestsBefore=local.length;
  await context.setOffline(true);
  await opener.press('Enter');
  const detail=page.getByRole('article',{name:'Tcoag Ireland Limited: group company formed'});
  await expect(detail).toBeFocused();
  const history=detail.getByRole('region',{name:'Irish CRO: company name history'});
  const filing=history.getByRole('region',{name:'Annual filing index'});
  await expect(history.getByRole('region',{name:'CRO Gazette name registration'})).toBeVisible();
  await expect(filing).toHaveCount(1);
  await expect(filing).toContainText('TCOAG IRELAND LIMITED, CRO 482053');
  await expect(filing).toContainText('not the underlying statements or a complete filing history');
  await expect(filing).toContainText('Receipt does not mean signature, approval, or publication.');
  await expect(filing).toContainText('These entries establish no operating site or trade activity.');
  await expect(filing.getByRole('article')).toHaveCount(3);
  for(const [resourceYear,submission,accounts,effective,received] of filingRows){
    const row=filing.getByRole('article',{name:'CRO filing '+submission,exact:true});
    await expect(row).toContainText('CRO resource year '+resourceYear);
    for(const [label,date] of [['Accounts to',accounts],['Submission effective date (CRO field)',effective],['Received by CRO',received]])
      await expect(row.locator('dt').filter({hasText:label}).locator('+ dd').locator('time')).toHaveAttribute('datetime',date);
  }
  const audit=filing.getByText('Audit the annual filing index',{exact:true});
  await audit.press('Enter');
  await expect(audit).toBeFocused();
  await expect(filing).toContainText('2026-12-04 UTC');
  await expect(filing.getByText('/result/records/0',{exact:true})).toHaveCount(3);
  await expect(filing.getByText('/result/resources',{exact:true})).toBeVisible();
  await expect(filing.getByRole('link',{name:'Open the official CRO filing catalogue (new tab)'})).toHaveAttribute('href','https://opendata.cro.ie/dataset/financial-statements');
  await expect(filing.getByRole('link',{name:'CC BY 4.0 (new tab)'})).toHaveAttribute('href','https://creativecommons.org/licenses/by/4.0/');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await filing.screenshot({path:info.outputPath('cro-annual-filing-index-'+width+'.png')});
  await page.goBack();
  await expect(page).toHaveURL(before);
  await expect(opener).toBeFocused();
  await expect(filing).toHaveCount(0);
  await page.goForward();
  await expect(detail).toBeFocused();
  await expect(filing).toBeVisible();

  expect(local).toHaveLength(requestsBefore);
  expect(local.some(x=>/filing-index|\/opendata|\.pdf$/.test(x))).toBeFalsy();
  expect(outbound).toEqual([]);
  expect(errors).toEqual([]);
});

test('Irish filing index cannot escape exact Organization scope or enter canonical downloads',async({page})=>{
  const filing=page.getByRole('region',{name:'Annual filing index'});
  for(const [route,anchor] of [
    ['organization?record=org-tcoag-ie','Tcoag Ireland Limited: group company formed'],
    ['organization?country=IE&record=org-tcoag-ie','Tcoag Ireland Limited: group company formed'],
  ]){
    await page.goto('/#/'+route);
    await expect(page.getByRole('article',{name:anchor,exact:true})).toBeVisible();
    await expect(filing).toHaveCount(1);
  }
  await page.goto('/#/organization?record=org-trinity-coagulation-assets');
  await expect(page.getByRole('article',{name:'Trinity Biotech’s coagulation-business sale'})).toBeVisible();
  await expect(filing).toHaveCount(0);
  await page.goto('/#/organization?country=DE&record=org-tcoag-de');
  await expect(page.getByRole('article',{name:'Tcoag Deutschland GmbH: listed subsidiary'})).toBeVisible();
  await expect(filing).toHaveCount(0);
  await page.goto('/#/organization?country=DE&record=org-tcoag-ie');
  await expect(page.getByText('This evidence record is unavailable in the current view.')).toBeVisible();
  await expect(filing).toHaveCount(0);
  await page.goto('/#/evidence?q=Tcoag&country=IE&record=org-tcoag-ie');
  await expect(page.getByRole('article',{name:'Tcoag Ireland Limited: group company formed'})).toBeVisible();
  await expect(filing).toHaveCount(0);
  for(const name of ['Download CSV','Download JSON']){
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name,exact:true}).click()]);
    const path=await download.path();
    if(!path)throw Error('No evidence download path');
    const text=await readFile(path,'utf8');
    expect(text).toContain('org-tcoag-ie');
    for(const [,submission] of filingRows)expect(text).not.toContain(submission);
    expect(text).not.toContain('opendata.cro.ie/dataset/financial-statements');
  }
});
