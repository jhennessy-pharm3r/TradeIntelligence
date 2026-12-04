import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(width+'px historical FT900 cohort preserves published revisions under offline selection and Back',async({page,context})=>{
    const requests:string[]=[];
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      requests.push(url.href);
      return url.origin==='http://127.0.0.1:4173'?route.continue():route.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/trade?country=US');
    const market=page.getByRole('region',{name:'U.S. national import context',exact:true});
    const select=market.getByLabel('Earlier published issue');
    const issue=(name:string)=>market.getByRole('article',{name:name+' FT900 issue',exact:true});
    const cell=(name:string,label:string)=>issue(name).getByRole('row')
      .filter({has:page.getByRole('rowheader',{name:label,exact:true})}).getByRole('cell');
    const findings=page.getByRole('region',{name:'Findings you can verify',exact:true});
    await expect(findings).toContainText('2 records in view');
    await expect(select).toHaveValue('2026-08');
    await expect(select.getByRole('option')).toHaveCount(20);
    await expect(cell('August 2026','August 2026')).toHaveText('5,645');
    await expect(cell('September 2026','August 2026 (R)')).toHaveText('5,643');
    await expect(market).toContainText('Twenty-one fixed FT900 issues');
    const initial=[...requests];
    const initialHistory=await page.evaluate(()=>history.length);
    await context.setOffline(true);

    await select.press('End');
    await expect(select).toHaveValue('2025-01');
    await expect(issue('January 2025').locator('time')).toHaveAttribute('datetime','2025-03-06');
    await expect(cell('January 2025','December 2024 (R)')).toHaveText('5,505');
    await expect(cell('January 2025','Year-to-Date 2024 (R)')).toHaveText('5,037');
    await select.press('ArrowUp');
    await expect(select).toHaveValue('2025-02');
    await expect(cell('February 2025','Monthly Change')).toHaveText('+462');

    await select.selectOption('2025-03');
    await expect(cell('March 2025','March 2025')).toHaveText('5,666');
    await select.selectOption('2025-04');
    const april=issue('April 2025');
    await expect(april.locator('time')).toHaveAttribute('datetime','2025-06-05');
    await expect(cell('April 2025','March 2025')).toHaveText('5,722');
    await expect(cell('April 2025','March 2025 (R)')).toHaveCount(0);
    await expect(april).toContainText('The unmarked March 2025 comparator is 5,722 here; the separate original March 2025 issue printed 5,666.');
    await expect(april).toContainText('January through April in each year');
    await april.locator('summary').press('Enter');
    await expect(april.locator('summary')).toBeFocused();
    await expect(april).toContainText('Annual revision notice, PDF page 5');
    await expect(april.getByRole('link',{name:'Open original revision notice (new tab)',exact:true}))
      .toHaveAttribute('href','https://www.bea.gov/sites/default/files/2025-06/trad0425.pdf#page=5');
    await expect(april).toContainText('Direct XLSX, sheet 8, A96:G96');
    await expect(april.getByRole('link',{name:'Open original PDF (new tab)',exact:true}))
      .toHaveAttribute('href','https://www.bea.gov/sites/default/files/2025-06/trad0425.pdf#page=24');

    await select.selectOption('2025-08');
    await expect(issue('August 2025').locator('time')).toHaveAttribute('datetime','2025-11-19');
    await expect(cell('August 2025','Monthly Change')).toHaveText('−415');
    await select.selectOption('2025-09');
    await expect(issue('September 2025').locator('time')).toHaveAttribute('datetime','2025-12-11');
    await expect(cell('September 2025','Monthly Change')).toHaveText('−275');
    await expect(issue('September 2025')).not.toContainText('−276');
    await expect(market.getByRole('article')).toHaveCount(2);
    await expect(findings).not.toContainText('50,621');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await page.evaluate(()=>history.length)).toBe(initialHistory);

    const jurisdiction=page.getByRole('search').getByLabel('Evidence jurisdiction');
    await jurisdiction.selectOption('FR');
    await expect(page).toHaveURL('#/trade?country=FR');
    await expect(market.getByRole('status')).toContainText('National figures are hidden');
    await expect(market.getByRole('table')).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL('#/trade?country=US');
    await expect(select).toHaveValue('2025-09');
    const search=page.getByRole('search').getByLabel('Search published evidence');
    await search.fill('medical equipment');
    await search.press('Enter');
    await expect(page).toHaveURL('#/trade?q=medical+equipment&country=US');
    await expect(market.getByRole('table')).toHaveCount(0);
    await expect(market.getByRole('link',{name:/original/i})).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL('#/trade?country=US');
    await expect(search).toHaveValue('');
    await expect(select).toHaveValue('2025-09');
    await expect(cell('September 2025','Monthly Change')).toHaveText('−275');
    expect(requests).toEqual(initial);
    expect(context.pages()).toHaveLength(1);
  });
}
