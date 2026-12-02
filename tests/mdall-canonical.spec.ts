import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

for(const width of [320,1440])test(`MDALL IDs and dates fit on one line and company names wrap by word at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/products?country=CA');
  const register=page.getByRole('region',{name:'Canada · MDALL register'});
  const rows=register.locator('[data-analytical-row]');
  await expect(rows).toHaveCount(12);
  const measured=await rows.evaluateAll(all=>all.map(row=>{
    const spans=Array.from(row.querySelectorAll('td > span:last-child'));
    const measure=(text:ChildNode,start:number,end:number)=>{
      const range=document.createRange();
      range.setStart(text,start);range.setEnd(text,end);
      return new Set(Array.from(range.getClientRects(),rect=>rect.top)).size;
    };
    const pair=spans.find(cell=>/^\d+\/\d+$/.test(cell.textContent??''))!.firstChild!;
    const date=spans.find(cell=>/^\d{4}-\d{2}-\d{2}$/.test(cell.textContent??''))!.firstChild!;
    const company=spans.find(cell=>/^(DIAGNOSTICA|TCOAG) /.test(cell.textContent??''))!.firstChild!;
    return {
      pair:measure(pair,0,pair.textContent!.length),
      date:measure(date,0,date.textContent!.length),
      words:[...company.textContent!.matchAll(/\S+/g)].map(m=>measure(company,m.index,m.index+m[0].length)),
    };
  }));
  expect(measured).toHaveLength(12);
  for(const {pair,date,words} of measured){
    expect(pair).toBe(1);
    expect(date).toBe(1);
    expect(words.length).toBeGreaterThan(1);
    expect(words.every(lines=>lines===1)).toBe(true);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

for(const width of [320,1440])test(`Canada MDALL published pairs preserve exact scope and no extra device count at ${width}px`,async({page,context})=>{
  const attempted:string[]=[];
  await context.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    attempted.push(route.request().url());return route.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/products?country=CA');
  const product=page.getByRole('region',{name:'Product identity and registration evidence'});
  const register=product.getByRole('region',{name:'Canada · MDALL register'});
  await expect(register.locator('[data-analytical-row]')).toHaveCount(12);
  await expect(product).toContainText('Published evidence');
  await expect(product).not.toContainText('Supporting observations');
  const companion=page.getByRole('region',{name:'Canada equipment source companions'});
  await expect(companion).toContainText('not another cohort');
  await expect(companion).toContainText('12 of 12 reviewed licence–device records');
  await context.setOffline(true);
  const query=register.getByRole('textbox',{name:'Search this table'});
  await query.fill('812253');await query.press('Enter');
  await expect(register.locator('[data-analytical-row]')).toHaveCount(2);
  const downloading=page.waitForEvent('download');
  await register.getByRole('button',{name:'Export table JSON'}).click();
  const exported=JSON.parse(readFileSync((await (await downloading).path())!,'utf8'));
  expect(exported.cohort).toBe('canonical');expect(exported.row_count).toBe(2);
  expect(exported.rows.map((v:{values:{identifier:string}})=>v.values.identifier)).toEqual(['69138/812253','97027/812253']);
  const link=register.getByRole('link',{name:/Open evidence for 69138\/812253/});
  await link.press('Enter');
  const detail=page.getByRole('region',{name:'Health Canada licence and device evidence'});
  await expect(detail).toContainText('2017-03-29');
  await expect(detail).toContainText('Parent licence first issue');
  await expect(detail).toContainText('MDALL database refresh date');
  await expect(detail.locator('dt').filter({hasText:/^Company ID recorded on parent licence$/}).locator('xpath=following-sibling::dd[1]')).toHaveText('103099');
  await expect(detail.locator('dt').filter({hasText:/^Name in separate company record$/}).locator('xpath=following-sibling::dd[1]')).toHaveText('DIAGNOSTICA STAGO SAS');
  await expect(detail).not.toContainText('Company named on the parent licence');
  await expect(detail).toContainText('does not establish current licence or device status');
  await expect(detail.getByRole('link',{name:'Open Government Licence – Canada'})).toHaveAttribute('href',/open-government-licence-canada/);
  await expect(detail.getByRole('link',{name:'Read the existing source companion for 69138/812253'}))
    .toHaveAttribute('href','#/products?q=69138%2F812253&country=CA');
  await detail.getByText('Audit the parent licence and company name separately',{exact:true}).press('Enter');
  await expect(detail.getByRole('link',{name:'Open Parent licence 69138 original (new tab)'})).toHaveAttribute('href',/licence\/\?id=69138&lang=en&type=json$/);
  await expect(detail.getByRole('link',{name:'Open MDALL company 103099 original (new tab)'})).toHaveAttribute('href',/company\/\?id=103099&type=json$/);
  await expect(detail).toContainText('Exact parent licence response, root object');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.goBack();
  await expect(link).toBeFocused();
  await expect(query).toHaveValue('812253');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(attempted).toEqual([]);
});

test('legacy exact Canada supporting links resolve to the corresponding canonical pair only',async({page})=>{
  await page.goto('/#/products?country=CA&at-products-cohort=canada&at-products-observation=mdall%3A97027%2F812253');
  await expect(page).toHaveURL(/record=product-ca-mdall-97027-812253$/);
  const detail=page.getByRole('region',{name:'Health Canada licence and device evidence'});
  await expect(detail).toContainText('2020-01-06');
  await expect(detail).not.toContainText('2017-03-29');
  await page.goto('/#/products?country=CA&at-products-cohort=canada&at-products-observation=mdall%3A69138%2F999999');
  await expect(page.getByRole('region',{name:'Canada · MDALL register'})).toBeVisible();
  await expect(detail).toHaveCount(0);
  await page.goto('/#/products?country=CA&q=9138%2F812253');
  await expect(page.getByRole('region',{name:'Canada · MDALL register'}).locator('[data-analytical-row]')).toHaveCount(0);
});
