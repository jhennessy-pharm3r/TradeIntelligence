import {expect,test} from '@playwright/test';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

test('Taiwan FDA supporting records stay separate and are searchable and readable offline at 320px',async({page,context},testInfo)=>{
  const outbound:string[]=[];
  await context.route('**/*',req=>{
    if(new URL(req.request().url()).hostname==='127.0.0.1')return req.continue();
    outbound.push(req.request().url());return req.abort();
  });
  await page.setViewportSize({width:320,height:850});
  await page.goto('/#/products?q=STA%20Compact');
  const card=page.getByRole('region',{name:'Taiwan FDA instrument licence records'});
  const entry=page.getByRole('region',{name:'Equipment records by regulator'}).getByRole('link',{name:'View Taiwan FDA instrument records'});
  await entry.press('Enter');
  await expect(page).toHaveURL(/country=TW/);
  await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('TW');
  const rows=card.getByRole('region',{name:'Reviewed ordinary instrument records'});
  await expect(rows.locator('summary')).toHaveCount(2);
  await expect(card).toContainText('do not establish current authorization');
  await expect(card).toContainText('separate from published totals and downloads');
  const exact=rows.getByText('“Stago” STA Compact Max · 衛部醫器輸字第025849號',{exact:true});
  await exact.press('Enter');
  await expect(rows.getByText('2014/01/13',{exact:true})).toBeVisible();
  await expect(rows.getByText(/logical record 11501 .*18590/)).toBeVisible();
  await expect(rows.getByText(/logical record 11502 .*18595/)).toBeVisible();
  await card.getByText('Audit the Taiwan FDA source archive',{exact:true}).press('Enter');
  await expect(card.getByText('d15bca2326b94c937af84e4b9cbf4871e63fdde2e47323d1eee94d3c0059e502',{exact:true})).toBeVisible();
  await expect(card.getByRole('link',{name:/reuse licence/})).toHaveAttribute('href','https://data.gov.tw/license');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await card.screenshot({path:testInfo.outputPath('taiwan-fda-original-licences-320.png')});
  await page.goBack();
  await expect(entry).toBeVisible();
  await expect(page.getByRole('search').getByLabel('Search published evidence')).toHaveValue('STA Compact');
  await page.goto('/#/products?country=TW');
  await expect(rows.locator('summary')).toHaveCount(6);
  await page.goto('/#/products?q=024009&country=TW');
  await expect(rows).toContainText('not evidence of absence');
  await page.goto('/#/products?q='+encodeURIComponent('衛署醫器輸字第024009號')+'&country=TW');
  await expect(rows.locator('summary')).toHaveCount(1);
  await page.goto('/#/products?country=US');
  await expect(card).toHaveCount(0);
  expect(outbound).toEqual([]);
});

test('bundled Taiwan FDA data is only six records and source provenance, not raw or scoped acquisition proof',()=>{
  const js=readdirSync('dist',{recursive:true}).filter(p=>String(p).endsWith('.js'))
    .map(p=>readFileSync(join('dist',String(p)),'utf8')).join('\n');
  expect(js).toContain('衛署醫器輸字第024009號');
  // The exact unrelated generated FDA observation ID contains the Taiwan numeric sentinel.
  // Preserve the forbidden source marker check everywhere else in the bundle.
  expect(js.replaceAll('FDA-STAGO-3e42d5116105206d','')).not.toContain('105206');
  for(const marker of ['suffixOnlyUnrelatedRowsExcluded','selectedPermitKeys','71070976',
                        '衛部醫器輸壹字第024009號','申請商地址','主成分略述']){
    expect(js).not.toContain(marker);
  }
});
