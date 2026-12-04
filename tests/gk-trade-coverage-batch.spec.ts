import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(`${width}px trade preserves Stago archive-source receipts and excludes national market vintages offline`,async({page,context,baseURL})=>{
    const origin=new URL(baseURL!).origin;
    const requested:string[]=[];
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      requested.push(url.href);
      return url.origin===origin?route.continue():route.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/trade');
    const scope=page.getByRole('region',{name:'What the FDA records cover',exact:true});
    const calendar=scope.locator('details').filter({has:page.getByText('FDA Shipment Details archive receipt calendar',{exact:true})});
    const archive=scope.locator('details').filter({has:page.getByText(/^Original FDA Refusal Archives audit/)});
    const market=page.getByRole('region',{name:'U.S. national import context',exact:true});
    const findings=page.getByRole('region',{name:'Findings you can verify',exact:true});
    await expect(findings).toContainText('2 records in view');
    await expect(calendar).not.toHaveAttribute('open','');
    await expect(archive).not.toHaveAttribute('open','');
    await expect(market).toHaveCount(0);
    expect(requested.every(url=>new URL(url).origin===origin)).toBeTruthy();
    const loaded=[...requested];
    await context.setOffline(true);
    const historyLength=await page.evaluate(()=>history.length);
    const calendarOpener=calendar.locator(':scope > summary');
    await calendarOpener.press('Enter');
    await expect(calendarOpener).toBeFocused();
    await expect(calendar).toContainText('128 of 130 listed archive months have upstream-reported whole ZIP hashes and member receipts');
    await expect(calendar).toContainText('2 listed months remain unknown, not zero');
    await expect(calendar).toContainText('independently replayed none');
    await expect(calendar).not.toContainText(/103,953|7,679|248,068,055/);
    const years=calendar.getByLabel('Archive year');
    await expect(years).toHaveValue('2026');
    const row=(scope:typeof calendar,name:string)=>scope.getByRole('row').filter({has:page.getByRole('rowheader',{name,exact:true})});
    await expect(row(calendar,'October 2026')).toContainText('Upstream ZIP and member receipts · 4 member receipts');
    await expect(row(calendar,'January 2026')).toContainText('Upstream ZIP and member receipts');
    await expect(row(calendar,'November 2026')).toContainText('Unknown (no verified upstream receipt)');
    await expect(row(calendar,'December 2026')).toHaveCount(0);
    await years.press('Home');
    await expect(years).toHaveValue('2016');
    await expect(row(calendar,'January 2016')).toContainText('Upstream ZIP and member receipts · 5 member receipts');
    await expect(calendar.getByRole('table',{name:'2016 publisher-listed archive months'}).getByRole('row')).toHaveCount(13);
    await archive.locator('summary').press('Enter');
    await expect(archive).toContainText('129,639 unique source lines screened.');
    await expect(archive).not.toContainText('128 of 130 listed archive months have upstream-reported whole ZIP hashes and member receipts');
    await expect(calendar).not.toContainText('129,639');

    await expect(market).toHaveCount(0);
    expect(new URL(page.url()).hash).toBe('#/trade');
    expect(await page.evaluate(()=>history.length)).toBe(historyLength);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    const opener=findings.locator('a[data-finding-opener="finding:fda-refusal-line-ca5a98fe036e92e7ea23"]');
    await opener.press('Enter');
    await expect(calendar).toHaveCount(0);
    await expect(market.getByRole('table')).toHaveCount(0);
    await expect(page.getByRole('article',{name:'Tcoag Ireland Limited'})).toBeFocused();
    await page.goBack();
    await expect(opener).toBeFocused();
    await expect(calendar).not.toHaveAttribute('open','');
    await expect(market).toHaveCount(0);
    expect(new URL(page.url()).hash).toBe('#/trade');
    expect(context.pages()).toHaveLength(1);
    expect(requested).toEqual(loaded);
  });
}
