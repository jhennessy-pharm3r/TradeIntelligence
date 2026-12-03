import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(`${width}px trade keeps archive-source receipts and national market vintages separate offline`,async({page,context,baseURL})=>{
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
    const older=market.getByLabel('Earlier published issue');
    const findings=page.getByRole('region',{name:'Findings you can verify',exact:true});
    await expect(findings).toContainText('2 records in view');
    await expect(calendar).not.toHaveAttribute('open','');
    await expect(archive).not.toHaveAttribute('open','');
    await expect(older).toHaveValue('2026-08');
    expect(requested.every(url=>new URL(url).origin===origin)).toBeTruthy();
    const loaded=[...requested];
    await context.setOffline(true);
    const historyLength=await page.evaluate(()=>history.length);
    const calendarOpener=calendar.locator(':scope > summary');
    await calendarOpener.press('Enter');
    await expect(calendarOpener).toBeFocused();
    await expect(calendar).toContainText('128 of 130 listed archive months have upstream-reported whole ZIP hashes and member receipts');
    await expect(calendar).toContainText('2 listed months remain unknown, not zero');
    await expect(calendar.getByTestId('fda-original-replay-witness')).toContainText('4 of 131 currently listed months; 379 selected field locators checked');
    await expect(calendar.getByTestId('fda-original-replay-witness')).toContainText('0 canonical admissions');
    await expect(calendar).not.toContainText(/103,953|7,679|248,068,055/);
    const years=calendar.getByLabel('Archive year');
    await expect(years).toHaveValue('2026');
    const row=(scope:typeof calendar,name:string)=>scope.getByRole('row').filter({has:page.getByRole('rowheader',{name,exact:true})});
    await expect(row(calendar,'October 2026')).toContainText('Upstream ZIP and member receipts · 4 member receipts');
    await expect(row(calendar,'January 2026')).toContainText('Upstream ZIP and member receipts');
    await expect(row(calendar,'November 2026')).toHaveCount(0);
    await years.press('Home');
    await expect(years).toHaveValue('2016');
    await expect(row(calendar,'January 2016')).toContainText('Upstream ZIP and member receipts · 5 member receipts');
    await expect(calendar.getByRole('table',{name:'2016 archive months in the pinned inventory'}).getByRole('row')).toHaveCount(13);
    await archive.locator('summary').press('Enter');
    await expect(archive).toContainText('129,639 unique source lines screened.');
    await expect(archive).not.toContainText('128 of 130 listed archive months have upstream-reported whole ZIP hashes and member receipts');
    await expect(calendar).not.toContainText('129,639');

    await expect(older.getByRole('option')).toHaveText([
      'August 2026','July 2026','June 2026','May 2026','April 2026','March 2026','February 2026','January 2026',
      'December 2025','November 2025','October 2025','September 2025','August 2025','July 2025','June 2025',
      'May 2025','April 2025','March 2025','February 2025','January 2025',
    ]);
    const latest=market.getByRole('article',{name:'September 2026 FT900 issue'});
    await expect(row(latest,'August 2026 (R)')).toContainText('5,643');
    await expect(market.getByRole('article',{name:'August 2026 FT900 issue'})).toContainText('5,645');
    await older.press('End');
    await expect(older).toHaveValue('2025-01');
    await older.selectOption('2026-01');
    await expect(older).toHaveValue('2026-01');
    const january=market.getByRole('article',{name:'January 2026 FT900 issue'});
    await expect(row(january,'January 2026')).toContainText('5,157');
    await expect(row(january,'December 2025 (R)')).toBeVisible();
    await expect(row(january,'Year-to-Date 2025 (R)')).toBeVisible();
    const audit=january.locator('summary');
    await audit.press('Enter');
    await expect(audit).toBeFocused();
    await expect(january).toContainText('PDF page 32 (printed 10)');
    await expect(january.getByRole('link',{name:'Open original workbook ZIP (new tab)'})).toBeVisible();
    await older.selectOption('2026-04');
    const april=market.getByRole('article',{name:'April 2026 FT900 issue'});
    await expect(row(april,'April 2026')).toContainText('5,082');
    await expect(row(april,'March 2026')).toContainText('5,346');
    await expect(row(april,'March 2026 (R)')).toHaveCount(0);
    await expect(april).toContainText('that does not establish that the value is unchanged from the previous issue');
    await expect(january).toHaveCount(0);
    await expect(market.getByRole('table')).toHaveCount(2);
    await expect(findings).not.toContainText('5,082');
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
    await expect(april).toBeVisible();
    expect(new URL(page.url()).hash).toBe('#/trade');
    expect(context.pages()).toHaveLength(1);
    expect(requested).toEqual(loaded);
  });
}
