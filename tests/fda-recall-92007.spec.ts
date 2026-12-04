import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const summary='Historical FDA event 92007 · 3 product recall records';
const values=['Z-1575-2023','Z-1576-2023','Z-1577-2023'];

for(const width of [320,1440])test('One historical exact FEI event with three records, unchanged inventory and exports at '+width,async({page,context},info)=>{
  await page.setViewportSize({width,height:900});
  const outside:string[]=[];
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.hostname==='127.0.0.1')return r.continue();
    outside.push(url.href);
    return r.abort();
  });
  await page.goto('/#/organization?country=US');
  const coverage=page.getByRole('region',{name:'FDA recall and enforcement history'});
  await expect(coverage).toContainText('7 verified product recall records');
  await coverage.getByText('Source coverage and outstanding research',{exact:true}).press('Enter');
  await expect(coverage.getByText(/not a current unresolved total/)).toBeVisible();
  await expect(coverage.locator('dd')).toHaveText(['43','27','27','36','20']);
  const opener=coverage.getByRole('link',{name:/View verified recall and enforcement details/});
  await opener.focus();
  await opener.press('Enter');
  await expect(page).toHaveURL(/record=fda-facility-2245451$/);
  const panel=page.getByRole('region',{name:'FDA device recall records for this FEI'});
  await expect(panel).toContainText('7 product recall records under 4 reported FDA event IDs');
  const control=panel.getByText(summary,{exact:true});
  await expect(control).toHaveCount(1);
  await expect(panel.getByRole('list',{name:'Product recall records for event 92007'})).toHaveCount(0);
  await control.focus();
  await control.press('Enter');
  await expect(control).toBeFocused();
  const event=control.locator('..');
  await expect(event).toContainText('one separate 2023 event');
  await expect(event).toContainText('not part of the 2025 cohort');
  await expect(event.locator('time')).toHaveText(['2023-03-22','2023-05-10','2026-12-03']);
  const list=event.getByRole('list',{name:'Product recall records for event 92007'});
  await expect(list.getByRole('listitem')).toHaveCount(3);
  for(const [i,num] of values.entries())await expect(list.getByRole('listitem').nth(i)).toContainText(num);
  await expect(event).toContainText('not evidence of equivalent models, variants, or UDIs');
  const href=await event.getByRole('link').getAttribute('href');
  expect(new URL(href!).searchParams.get('search')).toBe('res_event_number:"92007"');
  const current=panel.getByText('FDA event 97287 · 4 product records',{exact:true});
  await current.press('Enter');
  await expect(panel.getByRole('list',{name:'Product recall records for event 97287'}).getByRole('listitem')).toHaveCount(4);
  await current.press('Enter');
  await control.scrollIntoViewIfNeeded();
  await event.screenshot({path:info.outputPath('recall-92007-'+width+'.png')});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

  const detail=page.url();
  await page.reload();
  await expect(page).toHaveURL(detail);
  await expect(control).toBeVisible();
  await page.goBack();
  await expect(opener).toBeFocused();
  await expect(control).toHaveCount(0);
  await page.goto('/#/organization?country=US&record=fda-facility-3004737529');
  await expect(page.getByRole('article',{name:'DSRV, INC.'})).toBeVisible();
  await expect(control).toHaveCount(0);

  for(const url of ['/organization?country=FR&record=fda-facility-2245451',
    '/products?country=US&record=fda-facility-2245451','/organization?country=US&q=Z-1575-2023']){
    await page.goto('/#'+url);
    await expect(page.getByRole('main')).toBeVisible();
    await expect(control).toHaveCount(0);
  }

  await page.goto('/#/evidence?country=US');
  const exporter=page.getByRole('region',{name:'Download evidence in view'});
  for(const type of ['CSV','JSON']){
    const button=exporter.getByRole('button',{name:'Download '+type,exact:true});
    await expect(button).toBeEnabled();
    const [download]=await Promise.all([page.waitForEvent('download'),button.click()]);
    const text=readFileSync((await download.path())!,'utf8');
    expect(text.length).toBeGreaterThan(20);
    for(const value of values)expect(text).not.toContain(value);
  }
  await page.goto('/#/evidence?country=US&q=Z-1575-2023');
  await expect(exporter.getByRole('button',{name:'Download CSV',exact:true})).toBeDisabled();
  await expect(exporter.getByRole('button',{name:'Download JSON',exact:true})).toBeDisabled();
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});

test('Production assets contain exact disclosed rows but not source-only acquisition metadata or raw files',()=>{
  const root=new URL('../dist/build-manifest.json',import.meta.url);
  const manifest=JSON.parse(readFileSync(root,'utf8'));
  const receiptBytes=readFileSync(new URL('../lanes/c02-fda-ordinary-recall-92007/receipt.json',import.meta.url));
  const receipt=JSON.parse(receiptBytes.toString('utf8'));
  const blobs=Object.keys(manifest.assets).filter((name:string)=>name.endsWith('.js')).map((name:string)=>readFileSync(new URL(name,root),'utf8'));
  expect(blobs.length).toBeGreaterThan(0);
  for(const value of values)expect(blobs.some((blob:string)=>blob.includes(value))).toBe(true);
  for(const token of ['recall-event.json','additionalDirectBodyHold','identicalBodyCaptures',
    createHash('sha256').update(receiptBytes).digest('hex'),...receipt.sources.map((source:{sha256:string})=>source.sha256)]){
    expect(blobs.some((blob:string)=>blob.includes(token)),token).toBe(false);
  }
});
