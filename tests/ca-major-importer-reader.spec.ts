import {readFile} from 'node:fs/promises';
import {expect,test} from '@playwright/test';
for(const width of [320,1440])test(`${width}px: Canadian major-importer reports preserve grain, unknowns and original locators`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/trade?country=CA');
  const panel=page.getByRole('region',{name:'Canadian major-importer listings',exact:true});
  const view=panel.getByLabel('Report view'),year=panel.getByLabel('Canadian data year');
  await expect(panel.getByText('61 of 61 rows match')).toBeVisible();
  await year.selectOption('2022');
  await expect(panel.getByText('2022 original unavailable.',{exact:true})).toBeVisible();
  await expect(panel.getByRole('table')).toHaveCount(0);
  await view.selectOption('national-10');
  await expect(panel.getByRole('table')).toBeVisible();
  await year.selectOption('2015');
  await expect(panel.getByText('2 of 2 rows match')).toBeVisible();
  const exact=panel.getByRole('link',{name:/Original ISED list for 2015 · 9027300090 · row/});
  await expect(exact).toHaveAttribute('href',/^https:\/\/ised-isde\.canada\.ca\/.*majorimportersbyhs102015\.csv$/);
  await view.selectOption('national-6');
  await expect(panel.getByText('2015 original unavailable.',{exact:true})).toBeVisible();
  await page.goBack();
  await expect(panel.getByText('2 of 2 rows match')).toBeVisible();
  await page.goto('/#/trade?country=CA&q=9027300090&at-ca-cid-report=national-10&at-ca-cid-year=2015');
  await expect(panel.getByText('1 of 1 rows match')).toBeVisible();
  await page.goto('/#/trade?country=CA&at-ca-cid-report=national-countries&at-ca-cid-year=2016&q=Nauru');
  await expect(panel.getByText('1 of 1 rows match')).toBeVisible();
  await expect(panel.getByRole('link',{name:/Original ISED list for 2016 · Nauru · row/})).toHaveAttribute('href',/majorimportersbycountry2016\.csv$/);
  await expect(panel.getByText('This country report covers all categories.',{exact:false})).toBeVisible();
  await expect(panel.getByRole('columnheader',{name:'Category code'})).toHaveCount(0);
  await view.selectOption('national-cities');
  await expect(panel.getByText('The reviewed city reports list no exact Stago Canada matches',{exact:false})).toBeVisible();
  await expect(panel.getByText('0 of 0 rows match')).toBeVisible();
  await panel.getByText('Original files checked for this view',{exact:true}).click();
  await expect(panel.getByRole('link',{name:'2016 original report',exact:true})).toHaveAttribute('href',/majorimportersbycity2016\.csv$/);
  await panel.getByRole('link',{name:'Canada company history',exact:true}).press('Enter');
  await expect(page.getByRole('heading',{name:'Canada company history',exact:true})).toBeVisible();
  await page.goBack();
  await expect(panel.getByLabel('Report view')).toHaveValue('national-cities');

  await page.goto('/#/trade?country=US');
  await expect(page.getByRole('heading',{name:/Historical FDA activity/})).toBeVisible();
  await expect(panel).toHaveCount(0);
});

for(const width of [320,1440])test(`sorting a Canadian deep link keeps its export scoped at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/trade?country=CA&x=?&at-ca-cid-report=national-10&at-ca-cid-year=2015');
  const panel=page.getByRole('region',{name:'Canadian major-importer listings',exact:true});
  await expect(panel.getByText('2 of 2 rows match')).toBeVisible();
  if(width===320)await panel.getByLabel('Sort by').selectOption('code:desc');
  else {
    const sort=panel.getByRole('button',{name:'Category code',exact:true});
    await sort.click();
    await expect(panel.getByRole('columnheader',{name:'Category code',exact:true})).toHaveAttribute('aria-sort','ascending');
    await sort.click();
  }
  await expect(page).toHaveURL(url=>{
    const hash=url.hash, params=new URLSearchParams(hash.slice(hash.indexOf('?')+1));
    return params.get('at-trade-ca-cid-sort')==='code'&&params.get('at-ca-cid-report')==='national-10'&&params.get('at-ca-cid-year')==='2015';
  });
  await expect(panel.getByText('2 of 2 rows match')).toBeVisible();
  await expect(panel.getByRole('link',{name:/Original ISED list for 2015/}).first()).toHaveAccessibleName(/9027900000/);
  const task=page.waitForEvent('download');
  await panel.getByRole('button',{name:'Export table JSON',exact:true}).click();
  const downloaded=JSON.parse(await readFile((await(await task).path())!,'utf8'));
  expect(downloaded.row_count).toBe(2);
  expect(downloaded.filters.scope).toMatchObject({reportGrain:'HS10',dataYear:'2015',country:'CA'});
  expect(downloaded.rows.map((r:{values:{code:string}})=>r.values.code)).toEqual(['9027900000','9027300090']);
});
