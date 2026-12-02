import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

const receipt=JSON.parse(readFileSync('lanes/d-i-ca-catalogue-module/receipt.json','utf8'));
const title='Canada-hosted Stago catalogue';

for(const width of [1440,320]){
  test(`${width}px exact Products REF shows the supporting bibliography offline without changing canonical catalogue findings`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      if(new URL(r.request().url()).origin==='http://127.0.0.1:4173')return r.continue();
      outbound.push(r.request().url());return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/products?q=87509');
    const passport=page.getByRole('article',{name:'Catalogue reference 87509'});
    const card=passport.getByRole('region',{name:title});
    const ledger=page.getByRole('region',{name:'Findings you can verify'});
    const query=page.getByLabel('Search published evidence');
    const jurisdiction=page.getByLabel('Evidence jurisdiction');
    const audit=card.getByText('Audit the Canada-hosted catalogue source',{exact:true});
    await expect(card).toHaveCount(1);
    await expect(passport.getByRole('link',{name:/Open catalogue evidence/})).toHaveCount(2);
    await expect(ledger).toContainText('2 records in view');
    await expect(card).toContainText('REF 87509 · Instrument Transfer Module');
    await expect(card).toContainText('physical PDF page 8');
    await expect(card).toContainText('Source languageEnglish');
    await expect(card).toContainText('Printed edition dateNot verified');
    await expect(card).toContainText('Canada identifies the source host, not an asserted market');
    await expect(card).toContainText('shared REF does not establish model equivalence, Canadian market authorization or current availability');
    await expect(card).toContainText('comparison index says 29 pages; the checked original has 55 physical pages');
    await expect(card).toContainText('reason for the difference is unknown');
    await expect(card.getByText(receipt.source.sha256,{exact:true})).toBeHidden();

    await context.setOffline(true);
    await audit.focus();
    await audit.press('Space');
    await expect(audit).toBeFocused();
    await expect(card.getByText(receipt.source.sha256,{exact:true})).toBeVisible();
    await expect(card).toContainText('14,283,619 bytes');
    await expect(card).toContainText('ca-2025 (not a printed edition date)');
    await expect(card).toContainText('2025-02-14 (not a publication date)');
    await expect(card.getByRole('link',{name:'Open the pinned source receipt (new tab)'}))
      .toHaveAttribute('href',/\/0736d5d590447e007adf03ff08a6500459ad0f51\/lanes\/d-i-ca-catalogue-module\/receipt\.json$/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await card.screenshot({path:info.outputPath(`ca-catalogue-module-${width}.png`)});

    const prior=passport.getByRole('link',{name:/Open catalogue evidence .*2025/});
    await prior.focus();
    await prior.press('Enter');
    await expect(page).toHaveURL(/#\/products\?q=87509&record=product-catalogue-order-2025-87509$/);
    await expect(ledger.getByRole('article',{name:'Instrument Transfer Module'})).toBeFocused();
    await expect(page.getByRole('region',{name:title})).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/#\/products\?q=87509$/);
    await expect(prior).toBeFocused();
    await expect(card).toBeVisible();

    await query.fill('87508');
    await query.press('Enter');
    await expect(page).toHaveURL(/#\/products\?q=87508$/);
    await expect(page.getByRole('region',{name:title})).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/#\/products\?q=87509$/);
    await expect(query).toHaveValue('87509');
    await expect(card).toBeVisible();

    await jurisdiction.selectOption('US');
    await expect(page).toHaveURL(/#\/products\?q=87509&country=US$/);
    await expect(page.getByRole('region',{name:title})).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/#\/products\?q=87509$/);
    await expect(card).toBeVisible();
    expect(outbound).toEqual([]);
  });
}

test('Canadian bibliography is absent outside exact neutral Products REF and both export formats',async({page})=>{
  for(const url of ['/products?q=8750','/products?q=Instrument+Transfer+Module','/products?q=87509&country=CA',
    '/partners?q=87509','/evidence?q=87509']){
    await page.goto('/#'+url);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(page.getByRole('region',{name:title})).toHaveCount(0);
  }
  await expect(page.getByRole('region',{name:'Download evidence in view'}).getByRole('status')).toHaveText('2 findings available to download.');
  await expect(page.getByRole('button',{name:'Download JSON'})).toBeEnabled();
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeEnabled();
});
