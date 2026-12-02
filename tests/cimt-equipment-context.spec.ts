import {readFile} from 'node:fs/promises';
import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(width+'px CIMT aggregates preserve missing values and separate source scope offline',async({page,context,baseURL})=>{
    const requests:string[]=[],errors:string[]=[];
    const origin=new URL(baseURL!).origin;
    page.on('pageerror',error=>errors.push(error.message));
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      requests.push(url.href);
      return url.origin===origin?route.continue():route.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/trade?geo=DE');
    const cimt=page.getByRole('region',{name:'Canadian import context: selected equipment and origins'});
    const hiddenStatus=cimt.getByRole('status').filter({hasText:'Canadian aggregate figures are hidden in this view.'});
    const annual=cimt.getByRole('region',{name:'Annual values for the selected Canadian imports'});
    const monthly=cimt.getByRole('region',{name:'Monthly slots for the selected Canadian imports'});
    const eu=page.getByRole('region',{name:'EU import context: selected equipment'});
    const us=page.getByRole('region',{name:'U.S. national import context',exact:true});
    const canonical=page.getByRole('region',{name:'Findings you can verify',exact:true});
    await expect(annual.getByText('8 of 8 rows match')).toBeVisible();
    await expect(monthly.getByText('96 of 96 rows match')).toBeVisible();
    await expect(cimt).toContainText('95 of 96 monthly slots observed.');
    await expect(cimt.getByText('Market context, not company trade.',{exact:true})).toBeVisible();
    await expect(cimt.getByText(/November 2024 and the 2024 annual value are unknown, not zero/)).toBeVisible();
    const howTo=cimt.locator('details').filter({has:page.getByText('How to read these figures',{exact:true})});
    const origins=howTo.getByText(/Reported origin is not the country of export or shipping/);
    const valuation=howTo.getByText(/FOB at the place of direct shipment/);
    await expect(origins).toBeHidden();
    await expect(valuation).toBeHidden();
    if(width===320){
      await cimt.evaluate(el=>el.scrollIntoView({block:'start'}));
      const annualHeading=annual.getByRole('heading',{name:'Annual values for the selected Canadian imports'});
      const count=cimt.getByText('95 of 96 monthly slots observed.',{exact:true});
      const unknown=cimt.getByText(/November 2024 and the 2024 annual value are unknown, not zero/);
      await expect(count).toBeInViewport({ratio:1});
      await expect(unknown).toBeInViewport({ratio:1});
      await expect(annualHeading).toBeInViewport({ratio:1});
    }
    await expect(eu.getByText('10 of 10 rows match')).toBeVisible();
    await expect(us.getByRole('figure')).toContainText('5,543');
    await expect(canonical).toContainText('2 records in view');
    const initial=[...requests];
    await context.setOffline(true);
    await howTo.getByText('How to read these figures',{exact:true}).press('Enter');
    await expect(origins).toBeVisible();
    await expect(valuation).toBeVisible();
    for(const statement of [/clearance is not final destination/,/not as-issued monthly releases or current estimates/,
      /Atlas geography does not filter these Canadian aggregates/,/An annual value requires all 12 months/,
      /No company trade, route, shipment count, importer, product match or tariff is inferred/])
      await expect(howTo.getByText(statement)).toBeVisible();
    await howTo.getByText('How to read these figures',{exact:true}).press('Enter');
    await expect(valuation).toBeHidden();

    const originFilter=annual.getByRole('combobox',{name:'Reported country of origin',exact:true});
    await originFilter.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(annual.getByText('4 of 8 rows match')).toBeVisible();
    await expect(page).toHaveURL(/geo=DE/);
    await annual.getByRole('combobox',{name:'Equipment category',exact:true}).selectOption({label:'Electrocardiograph equipment'});
    await expect(annual.getByText('2 of 8 rows match')).toBeVisible();
    await expect(annual.getByText('Not reported',{exact:true})).toBeVisible();
    await expect(annual.getByText('284530',{exact:true})).toBeVisible();
    await expect(monthly.getByText('96 of 96 rows match')).toBeVisible();
    await expect(eu.getByText('10 of 10 rows match')).toBeVisible();
    await expect(canonical).toContainText('2 records in view');
    const [annualExport]=await Promise.all([
      page.waitForEvent('download'),annual.getByRole('button',{name:'Export table JSON'}).press('Enter'),
    ]);
    const annualData=JSON.parse(await readFile((await annualExport.path())!,'utf8'));
    expect(annualData).toMatchObject({cohort:'context',row_count:2,grain:expect.stringContaining('requires 12 observed months'),
      limits:expect.stringContaining('Selected Statistics Canada groups, not companies. Unknown is not zero. No route, shipment, importer, product match or tariff inference.'),
      filters:{scope:{originScope:'France and Germany',publisher:'Statistics Canada',valueUnit:'CAD, unscaled nominal dollars',
        comparability:'Separate from U.S. FT900 and Eurostat; not a shared series'}},rows:[
      {detail_route:null,values:{year:2024,value_cad:null,months_observed:11}},
      {detail_route:null,values:{year:2025,value_cad:284530,months_observed:12}},
    ]});
    expect(annualExport.suggestedFilename()).toContain('trade-ca-cimt-equipment-annual-context-');
    await monthly.getByRole('textbox',{name:'Search this table'}).fill('cimt-2024-11-FR-901811');
    await monthly.getByRole('textbox',{name:'Search this table'}).press('Enter');
    await expect(monthly.getByText('1 of 96 rows match')).toBeVisible();
    await expect(monthly.getByText('Not reported',{exact:true})).toBeVisible();
    const [monthlyExport]=await Promise.all([
      page.waitForEvent('download'),monthly.getByRole('button',{name:'Export table JSON'}).press('Enter'),
    ]);
    const monthlyData=JSON.parse(await readFile((await monthlyExport.path())!,'utf8'));
    expect(monthlyData).toMatchObject({cohort:'context',row_count:1,rows:[
      {detail_route:null,values:{month:'2024-11',origin:'France',value_cad:null}},
    ]});
    expect(monthlyExport.suggestedFilename()).toContain('trade-ca-cimt-equipment-monthly-context-');
    const [monthlyCsv]=await Promise.all([
      page.waitForEvent('download'),monthly.getByRole('button',{name:'Export table CSV'}).press('Enter'),
    ]);
    const csv=await readFile((await monthlyCsv.path())!,'utf8');
    expect(csv.split('\r\n')).toHaveLength(3);
    expect(csv).toContain('"cimt-2024-11-FR-901811","","2024-11","France","Electrocardiograph equipment",""\r\n');
    expect(csv).not.toContain('284530');
    expect(csv).not.toContain('at-trade');
    await page.goBack();
    await expect(monthly.getByText('96 of 96 rows match')).toBeVisible();
    await expect(annual.getByText('2 of 8 rows match')).toBeVisible();
    await page.goBack();
    await expect(annual.getByText('4 of 8 rows match')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL('#/trade?geo=DE');
    await expect(annual.getByText('8 of 8 rows match')).toBeVisible();

    await cimt.getByText('Statistics Canada sources, archive vintages and reuse',{exact:true}).press('Enter');
    await expect(cimt.getByRole('link',{name:'Open Government Licence – Canada'})).toBeVisible();
    await expect(cimt).toContainText('ODPFN015_202412N.csv');
    await expect(cimt).toContainText('2026-11-04T13:30:55Z');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const search=page.getByRole('search').getByRole('textbox',{name:'Search published evidence',exact:true});
    await search.fill('Tcoag');
    await search.press('Enter');
    await expect(page).toHaveURL(/q=Tcoag/);
    await expect(hiddenStatus).toContainText('Clear the published evidence search');
    await expect(annual).toHaveCount(0);
    await expect(monthly).toHaveCount(0);
    await page.goBack();
    await expect(annual.getByText('8 of 8 rows match')).toBeVisible();
    await page.getByRole('search').getByLabel('Evidence jurisdiction').selectOption('US');
    await expect(hiddenStatus).toContainText('Choose All in this release');
    await expect(annual).toHaveCount(0);
    await page.goBack();
    await page.getByRole('region',{name:'Published FDA refusal records'}).getByRole('link',{name:'Open refusal evidence'}).last().press('Enter');
    await expect(page).toHaveURL(/record=fda-refusal-line-/);
    await expect(hiddenStatus).toContainText('Close the selected finding');
    await expect(annual).toHaveCount(0);
    await page.goBack();
    await expect(annual.getByText('8 of 8 rows match')).toBeVisible();
    await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:/Evidence library$/i}).press('Enter');
    await expect(cimt).toHaveCount(0);
    expect(requests).toEqual(initial);
    expect(errors).toEqual([]);
  });
}
