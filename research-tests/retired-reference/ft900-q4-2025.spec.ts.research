import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(width+'px separate Q4 2025 original prints remain correct through offline Trade and native Back',async({page,context})=>{
    const requests:string[]=[];
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      requests.push(url.href);
      return url.origin==='http://127.0.0.1:4173'?route.continue():route.abort();
    });
    const hashIs=async(hash:string)=>expect.poll(()=>new URL(page.url()).hash).toBe(hash);
    await page.setViewportSize({width,height:900});
    await page.goto('/#/trade?country=US');
    const scope=page.getByRole('region',{name:'U.S. national import context'});
    const edition=scope.getByLabel('Earlier published issue');
    const article=(label:string)=>scope.getByRole('article',{name:label+' FT900 issue',exact:true});
    const value=(issue:string,period:string)=>article(issue).getByRole('row')
      .filter({has:page.getByRole('rowheader',{name:period,exact:true})}).getByRole('cell');
    const findings=page.getByRole('region',{name:'Findings you can verify'});
    await expect(findings).toContainText('2 records in view');
    await expect(edition).toHaveValue('2026-08');
    await expect(article('September 2026')).toBeVisible();
    const loaded=[...requests];
    const historyLength=await page.evaluate(()=>history.length);
    await context.setOffline(true);

    await edition.selectOption('2025-10');
    await expect(edition).toHaveValue('2025-10');
    await expect(article('October 2025').locator('time')).toHaveAttribute('datetime','2026-01-08');
    await expect(value('October 2025','October 2025')).toHaveText('5,102');
    await expect(value('October 2025','Monthly Change')).toHaveText('−90');
    await expect(value('October 2025','Year-to-Date 2025')).toHaveText('55,728');
    await edition.press('ArrowUp');
    await expect(edition).toHaveValue('2025-11');
    await expect(article('November 2025').locator('time')).toHaveAttribute('datetime','2026-01-29');
    await expect(value('November 2025','October 2025 (R)')).toHaveText('5,095');
    await expect(value('November 2025','November 2025')).toHaveText('5,194');
    await expect(value('November 2025','Monthly Change')).toHaveText('+99');
    await edition.press('ArrowUp');
    await expect(edition).toHaveValue('2025-12');
    const december=article('December 2025');
    await expect(december.locator('time')).toHaveAttribute('datetime','2026-02-19');
    await expect(value('December 2025','November 2025 (R)')).toHaveText('5,189');
    await expect(value('December 2025','December 2025')).toHaveText('5,122');
    await expect(value('December 2025','Monthly Change')).toHaveText('−67');
    await expect(value('December 2025','Annual 2025')).toHaveText('65,978');
    await expect(value('December 2025','Annual 2024')).toHaveText('62,584');
    await expect(value('December 2025','Annual Change')).toHaveText('+3,394');
    await expect(december).toContainText('Annual means January through December in each year.');
    await expect(december).not.toContainText('Year-to-date');
    await expect(december.locator('summary')).toBeVisible();
    await december.locator('summary').press('Enter');
    await expect(december.locator('summary')).toBeFocused();
    await expect(december).toContainText('PDF page 25');
    await expect(december).toContainText('Direct XLSX, sheet 8, A87:G87');
    await expect(december.getByRole('link',{name:'Open original PDF (new tab)'}))
      .toHaveAttribute('href','https://www.bea.gov/sites/default/files/2026-02/trad1225.pdf#page=25');
    await expect(december.getByRole('link',{name:'Open original XLSX (new tab)'}))
      .toHaveAttribute('href','https://www.bea.gov/sites/default/files/2026-02/trad1225.xlsx');
    await expect(december).not.toContainText('ZIP SHA-256');
    await expect(findings).not.toContainText('65,978');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await page.evaluate(()=>history.length)).toBe(historyLength);
    await hashIs('#/trade?country=US');

    const jurisdiction=page.getByRole('search').getByLabel('Evidence jurisdiction');
    await jurisdiction.selectOption('FR');
    await hashIs('#/trade?country=FR');
    await expect(scope.getByRole('status')).toContainText('National figures are hidden in this view');
    await expect(scope.getByRole('table')).toHaveCount(0);
    await page.goBack();
    await hashIs('#/trade?country=US');
    await expect(edition).toHaveValue('2025-12');
    await expect(value('December 2025','Annual 2025')).toHaveText('65,978');
    const search=page.getByRole('search').getByLabel('Search published evidence');
    await search.fill('medical equipment');
    await search.press('Enter');
    await hashIs('#/trade?q=medical+equipment&country=US');
    await expect(scope.getByRole('table')).toHaveCount(0);
    await expect(scope.getByRole('link',{name:/Open original/})).toHaveCount(0);
    await page.goBack();
    await hashIs('#/trade?country=US');
    await expect(search).toHaveValue('');
    await expect(value('December 2025','Annual 2025')).toHaveText('65,978');
    expect(context.pages()).toHaveLength(1);
    expect(requests).toEqual(loaded);
  });
}
