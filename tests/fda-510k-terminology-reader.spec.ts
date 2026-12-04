import {expect,test,type Page} from '@playwright/test';
import {readFileSync} from 'node:fs';
const receipt=JSON.parse(readFileSync('lanes/f-i-fda-510k-terminology/receipt.json','utf8')) as typeof import('../lanes/f-i-fda-510k-terminology/receipt.json');

const helpTitle='How to read FDA 510(k) dates and codes';
const auditTitle='Audit the FDA terminology references';
const summary=(page:Page,title:string)=>page.getByText(title,{exact:true}).and(page.locator('summary'));
const canonicalRoute='#/products?q=K212183&country=US&record=fda-decision-jpa-k212183';

for(const width of [1440,320]){
  test(`${width}px Products 510(k) dates and literal code help works offline without changing query or findings`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      if(new URL(r.request().url()).origin==='http://127.0.0.1:4173')return r.continue();
      outbound.push(r.request().url());return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/products?q=K010324&country=US');
    const historical=page.getByRole('region',{name:'Selected historical FDA 510(k) decisions'});
    const help=summary(page,helpTitle);
    const panel=help.locator('..');
    const audit=summary(page,auditTitle);
    const search=page.getByLabel('Search published evidence');
    const jurisdiction=page.getByLabel('Evidence jurisdiction');
    await expect(historical.getByRole('article',{name:'K010324',exact:true})).toContainText('2001-04-09');
    await expect(historical.getByRole('status')).toHaveText('1 selected decision in view');
    await expect(historical.getByText(helpTitle,{exact:true})).toHaveCount(1);
    await expect(audit).toBeHidden();

    await context.setOffline(true);
    await help.focus();
    await help.press('Enter');
    await expect(help).toBeFocused();
    await expect(panel).toHaveAttribute('open','');
    await expect(panel).toContainText('date received is when FDA received the submission');
    await expect(panel).toContainText('decision date is when FDA made its decision');
    await expect(panel).toContainText('one submission record, not a count of devices');
    await expect(panel).toContainText('does not fill in any missing dates');
    await expect(panel).toContainText('short code SE “Substantially Equivalent.”');
    await expect(panel).toContainText('SESE “Substantially Equivalent” and SESR “Potential Recall.”');
    await expect(panel).toContainText('does not define a bare SE');
    await expect(panel).toContainText('not a code conversion');
    await expect(panel).toContainText('not an FDA recall record or action');
    await expect(panel).toContainText('does not show current approval or market status');
    await audit.focus();
    await audit.press('Space');
    await expect(audit).toBeFocused();
    const originals=audit.locator('..');
    for(const row of receipt.sources){
      await expect(originals.getByText(row.sha256,{exact:true})).toBeVisible();
      await expect(originals).toContainText(row.locator);
    }
    await expect(originals).toContainText('2023-03-08');
    await expect(originals).toContainText('2020-05-04 (UTC); publication date not printed.');
    await expect(originals.getByRole('link',{name:'openFDA fields PDF, page 1 (new tab)'}))
      .toHaveAttribute('href',receipt.sources[1].url+'#page=1');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await panel.screenshot({path:info.outputPath(`fda-510k-terminology-${width}.png`)});

    await search.fill('K212183');
    await search.press('Enter');
    await expect(page).toHaveURL(/#\/products\?q=K212183&country=US$/);
    await expect(historical.getByRole('status')).toHaveText('0 selected decisions in view');
    await expect(help).toHaveCount(0);
    const ledger=page.getByRole('region',{name:'Findings you can verify'});
    const link=ledger.locator(`a[href="${canonicalRoute}"]`);
    await link.focus();
    await link.press('Enter');
    await expect(page).toHaveURL(new RegExp(canonicalRoute.replace('?', '\\?')+'$'));
    const decision=page.getByRole('region',{name:'FDA decision facts in app'});
    await expect(decision).toContainText('Substantially Equivalent (SESE)');
    await expect(decision.getByText(helpTitle,{exact:true})).toBeVisible();
    await expect(page.getByRole('region',{name:'FDA decision letter: page 1'})).toBeVisible();
    await help.press('Enter');
    await expect(panel).toHaveAttribute('open','');
    await expect(panel).toContainText('not a code conversion');
    await page.goBack();
    await expect(page).toHaveURL(/#\/products\?q=K212183&country=US$/);
    await expect(link).toBeFocused();
    await expect(help).toHaveCount(0);

    await page.goBack();
    await expect(page).toHaveURL(/#\/products\?q=K010324&country=US$/);
    await expect(search).toHaveValue('K010324');
    await expect(jurisdiction).toHaveValue('US');
    await expect(historical.getByRole('status')).toHaveText('1 selected decision in view');
    const evidence=page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Evidence & coverage',exact:true});
    await evidence.press('Enter');
    await expect(page).toHaveURL(/#\/evidence\?q=K010324&country=US$/);
    await expect(help).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
    expect(outbound).toEqual([]);
  });
}

test('terminology references neither add search matches nor appear on non-510(k) detail routes',async({page})=>{
  const help=summary(page,helpTitle);
  for(const url of ['/products?q=SESR&country=US','/products?q=DEN180017&country=US',
    '/products?q=K010324&country=CA','/evidence?q=K212183&country=US&record=fda-decision-jpa-k212183','/regulation']){
    await page.goto('/#'+url);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(help).toHaveCount(0);
  }
});
