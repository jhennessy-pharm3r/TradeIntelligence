import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(width+'px Trade preserves archive receipt drill-down offline without national figures',async({page,context,baseURL})=>{
    const origin=new URL(baseURL!).origin;
    const requested:string[]=[];
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      requested.push(url.href);
      return url.origin===origin?route.continue():route.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/trade?country=US');
    const market=page.getByRole('region',{name:'U.S. national import context',exact:true});
    const archive=page.locator('details.shipment-receipt-calendar');
    const year=archive.getByLabel('Archive year');
    const canonical=page.getByRole('region',{name:'Findings you can verify',exact:true});
    await expect(canonical).toContainText('2 records in view');
    await expect(market).toHaveCount(0);
    const initial=[...requested];
    const historyBefore=await page.evaluate(()=>history.length);
    await context.setOffline(true);

    await archive.locator(':scope > summary').press('Enter');
    await expect(archive).toContainText('128 of 130 listed archive months');
    await expect(archive).toContainText('2 listed months remain unknown, not zero');
    await expect(year).toHaveValue('2026');
    const heat=archive.getByRole('list',{name:'2026 archive status heatmap'});
    await expect(heat.getByRole('listitem')).toHaveCount(12);
    await expect(heat.getByText('Not listed',{exact:true})).toHaveCount(1);
    await expect(heat.getByRole('listitem').filter({hasText:'Dec'})).toContainText('Not listed');
    const oct=heat.getByRole('button',{name:'October 2026: Upstream ZIP and member receipts'});
    await oct.press('Enter');
    await expect(oct).toHaveAttribute('aria-pressed','true');
    const single=archive.getByRole('table',{name:'October 2026 archive receipt status'});
    await expect(single.getByRole('row')).toHaveCount(2);
    await expect(single).toContainText('4 member receipts');
    await archive.getByRole('button',{name:'Show all 2026 listed months'}).press('Enter');
    await expect(oct).toBeFocused();
    await expect(archive.getByRole('table',{name:'2026 publisher-listed archive months'}).getByRole('row')).toHaveCount(12);
    for(const [value,label] of [['2026','November 2026'],['2021','July 2021'],['2025','March 2025']]){
      await year.selectOption(value);
      const tile=archive.getByRole('button',{name:label+': Unknown (no verified upstream receipt)'});
      await tile.press('Enter');
      const unknown=archive.getByRole('table',{name:label+' archive receipt status'});
      await expect(unknown).toContainText('Unknown (no verified upstream receipt)');
      await expect(unknown).not.toContainText('0 member receipts');
      await archive.getByRole('button',{name:'Show all '+value+' listed months'}).press('Enter');
      await expect(tile).toBeFocused();
    }
    await year.selectOption('2024');
    for(const label of ['October 2024','November 2024']){
      await archive.getByRole('button',{name:label+': Upstream ZIP and member receipts; repeated member payload reported'}).press('Enter');
      await expect(archive.getByRole('table',{name:label+' archive receipt status'})).toContainText('Repeated member payload across October and November 2024');
    }
    const counts=archive.getByText('ImportDemo archive-scoped counts',{exact:true});
    await expect(archive.getByText(/ImportDemo reported 618,060,224 scanned rows/)).toBeHidden();
    await counts.press('Enter');
    await expect(archive.getByText(/13,239 manufacturer-FEI-selected lines, and 2,257 separate manufacturer-name-review lines/)).toBeVisible();
    await expect(archive.getByText(/They do not count unique lines, shipments/)).toBeVisible();
    const historical=archive.getByText('Historical ImportDemo receipt snapshot',{exact:true});
    await expect(archive.getByText(/snapshot had 67 of 130/)).toBeHidden();
    await historical.press('Enter');
    await expect(archive.getByText(/snapshot had 67 of 130/)).toBeVisible();
    await expect(archive.getByRole('link',{name:'Open historical pinned ImportDemo receipt (new tab)'}))
      .toHaveAttribute('href',/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf/);
    await expect(archive.getByRole('link',{name:'Open current pinned ImportDemo receipt (new tab)'}))
      .toHaveAttribute('href',/ea81fd570c6f4cadd8531dc827f17dcda5f76f5b/);
    await year.press('Home');
    await expect(year).toHaveValue('2016');
    await expect(archive.getByRole('table',{name:'2016 publisher-listed archive months'}).getByRole('row')).toHaveCount(13);
    expect(await page.evaluate(()=>history.length)).toBe(historyBefore);

    const jurisdiction=page.getByRole('search').getByLabel('Evidence jurisdiction');
    await jurisdiction.selectOption('FR');
    await expect(page).toHaveURL('#/trade?country=FR');
    await expect(market).toHaveCount(0);
    await expect(archive).toContainText('128 of 130 listed archive months');
    await page.goBack();
    await expect(page).toHaveURL('#/trade?country=US');
    await expect(market).toHaveCount(0);
    await expect(canonical).toContainText('2 records in view');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(requested).toEqual(initial);
  });
}
