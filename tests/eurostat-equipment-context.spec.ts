import {readFile} from 'node:fs/promises';
import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(width+'px Trade keeps Eurostat aggregate data independent of company evidence',async({page,context,baseURL})=>{
    const requests:string[]=[], errors:string[]=[];
    const origin=new URL(baseURL!).origin;
    page.on('pageerror',error=>errors.push(error.message));
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      requests.push(url.href);
      return url.origin===origin?route.continue():route.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/trade?geo=FR');
    const market=page.getByRole('region',{name:'EU import context: selected equipment'});
    const table=market.getByRole('region',{name:'Extra-EU27 equipment imports'});
    const us=page.getByRole('region',{name:'U.S. national import context',exact:true});
    const canonical=page.getByRole('region',{name:'Findings you can verify',exact:true});
    await expect(table.getByText('10 of 10 rows match')).toBeVisible();
    await expect(market).toContainText('2026-11-13T11:00:00+0100');
    await expect(market).toContainText('current-price euros');
    await expect(market).toContainText('CIF basis for imports');
    await expect(market).toContainText('Atlas geography does not filter these EU-wide values.');
    await expect(market).toContainText('one revised dataset snapshot',{ignoreCase:true});
    await expect(us.getByRole('figure')).toContainText('5,543');
    await expect(canonical).toContainText('2 records in view');
    const initial=[...requests];
    await context.setOffline(true);

    const category=table.getByRole('combobox',{name:'Equipment category',exact:true});
    await category.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(table.getByText('5 of 10 rows match')).toBeVisible();
    await expect(page).toHaveURL(/geo=FR/);
    await table.getByRole('combobox',{name:'Statistical year',exact:true}).selectOption('2025');
    await expect(table.getByText('1 of 10 rows match')).toBeVisible();
    await expect(table.getByText('253673523',{exact:true})).toBeVisible();
    await expect(us.getByRole('figure')).toContainText('5,543');
    await expect(canonical).toContainText('2 records in view');
    const [download]=await Promise.all([
      page.waitForEvent('download'),table.getByRole('button',{name:'Export table JSON'}).press('Enter'),
    ]);
    expect(download.suggestedFilename()).toBe('trade-eu-comext-equipment-context-ds045409-eurostat-2026-11-13.json');
    const exported=JSON.parse(await readFile((await download.path())!,'utf8'));
    expect(exported).toMatchObject({cohort:'context',row_count:1,filters:{scope:{unit:'EUR, current prices',
      partnerAggregate:'EXT_EU27_2020'}},rows:[{detail_route:null,values:{value_eur:253673523}}]});

    await page.goBack();
    await expect(table.getByText('5 of 10 rows match')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL('#/trade?geo=FR');
    await expect(table.getByText('10 of 10 rows match')).toBeVisible();
    await market.getByText('Eurostat source and reuse',{exact:true}).press('Enter');
    await expect(market.getByRole('link',{name:'Official JSON-stat extract'})).toHaveAttribute('href',/^https:\/\/ec\.europa\.eu\/eurostat\/api\/comext\//);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const search=page.getByRole('search').getByRole('textbox',{name:'Search published evidence',exact:true});
    await search.fill('Tcoag');
    await search.press('Enter');
    await expect(page).toHaveURL(/q=Tcoag/);
    await expect(market.getByRole('status')).toContainText('Clear the published evidence search');
    await expect(table).toHaveCount(0);
    await expect(market.getByRole('link',{name:'Official JSON-stat extract'})).toHaveCount(0);
    await expect(canonical).toContainText('1 record in view');
    await page.goBack();
    await expect(table.getByText('10 of 10 rows match')).toBeVisible();

    const jurisdiction=page.getByRole('search').getByLabel('Evidence jurisdiction');
    await jurisdiction.selectOption('US');
    await expect(page).toHaveURL(/country=US/);
    await expect(market.getByRole('status')).toContainText('Choose All in this release');
    await expect(table).toHaveCount(0);
    await expect(us.getByRole('figure')).toContainText('5,543');
    await page.goBack();
    await expect(table.getByText('10 of 10 rows match')).toBeVisible();

    await page.getByRole('region',{name:'Published FDA refusal records'}).getByRole('link',{name:'Open refusal evidence'}).last().press('Enter');
    await expect(page).toHaveURL(/record=fda-refusal-line-/);
    await expect(market.getByRole('status')).toContainText('Close the selected finding');
    await expect(table).toHaveCount(0);
    await page.goBack();
    await expect(table.getByText('10 of 10 rows match')).toBeVisible();
    await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:/Evidence library$/i}).press('Enter');
    await expect(page).toHaveURL(/#\/evidence/);
    await expect(market).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Download JSON',exact:true})).toBeVisible();
    expect(requests).toEqual(initial);
    expect(errors).toEqual([]);
  });
}
