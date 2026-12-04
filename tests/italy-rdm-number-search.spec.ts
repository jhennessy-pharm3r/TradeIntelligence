import {expect,test,type Locator} from '@playwright/test';
import {readFileSync} from 'node:fs';

for(const width of [320,1440])test(`the printed RDM number finds the same Italy tuple and same supporting exports at ${width}px`,async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',request=>{
    if(new URL(request.request().url()).hostname==='127.0.0.1')return request.continue();
    outbound.push(request.request().url());return request.abort();
  });
  await page.setViewportSize({width,height:900});
  const start='/#/products?country=IT&at-products-cohort=italy&q=ST+GENESIA';
  await page.goto(start);
  const table=page.getByRole('region',{name:'Italy · Ministry of Health register',exact:true});
  const card=page.getByRole('region',{name:'Equipment records by regulator'}).getByRole('list',{name:'Reviewed source registers'});
  const record=page.getByRole('region',{name:'Reviewed ordinary instrument records'});
  const search=page.getByRole('search').getByLabel('Search published evidence');
  const keys=table.locator('[data-analytical-row]');
  await expect(keys).toHaveCount(2);
  const submit=async(q:string)=>{await search.fill(q);await search.press('Enter');};
  const download=async(button:Locator)=>{
    const [incoming]=await Promise.all([page.waitForEvent('download'),button.press('Enter')]);
    return readFileSync((await incoming.path())!,'utf8');
  };
  const pair=async()=>[
    await download(table.getByRole('button',{name:'Export table JSON'})),
    await download(table.getByRole('button',{name:'Export table CSV'})),
  ];
  await context.setOffline(true);
  await submit('2172798');
  await expect(card).toContainText('1 of 10');
  await expect(record.locator('summary')).toHaveText('ST GENESIA · 1/2172798');
  await expect(keys).toHaveCount(1);
  await expect(keys).toHaveAttribute('data-analytical-row','italy-rdm:1/2172798');
  const raw=await pair();
  expect(JSON.parse(raw[0]).rows.map((row:{row_id:string})=>row.row_id)).toEqual(['italy-rdm:1/2172798']);
  expect(raw[0]).not.toContain('q=');
  await submit('1/2172798');
  await expect(record.locator('summary')).toHaveCount(1);
  expect(await pair()).toEqual(raw);
  await page.goBack();
  await expect(search).toHaveValue('2172798');
  await expect(keys).toHaveCount(1);
  await page.goBack();
  await expect(search).toHaveValue('ST GENESIA');
  await expect(keys).toHaveCount(2);

  for(const tail of ['q=2172798&at-products-cohort=italy','country=IT&q=217279&at-products-cohort=italy',
    'country=IT&q=21727980&at-products-cohort=italy']){
    await page.goto('/#/products?'+tail);
    await expect(table).toBeVisible();
    await expect(keys).toHaveCount(0);
  }
  const exactScope='/#/products?country=IT&q=2172798&at-products-cohort=italy&at-products-observation=';
  const detail=page.getByRole('article',{name:'ST GENESIA',exact:true});
  for(const bare of ['2172798','italy-rdm:2172798']){
    await page.goto(exactScope+encodeURIComponent(bare));
    await expect(keys).toHaveCount(1);
    await expect(detail).toHaveCount(0);
  }
  await page.goto(exactScope+encodeURIComponent('italy-rdm:1/2172798'));
  await expect(detail).toContainText('Exact source identifier1/2172798');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outbound).toEqual([]);
});
