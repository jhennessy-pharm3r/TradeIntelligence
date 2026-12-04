import {expect,test,type Locator} from '@playwright/test';
import {readFileSync} from 'node:fs';

for(const width of [320,1440])test('Trade dashboard search and jurisdiction cannot erase blocked archive scope '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 const status=h.getByRole('status',{name:'Selected archive coverage'});
 const csv=h.getByRole('button',{name:/Export filtered aggregate CSV/});
 const json=h.getByRole('button',{name:/Export rows and coverage/});
 const form=page.getByRole('search');
 const search=form.getByLabel('Search published evidence');
 const jurisdiction=form.getByLabel('Evidence jurisdiction');
 const query=()=>{const hash=new URL(page.url()).hash;return new URLSearchParams(hash.slice(hash.indexOf('?')));};
 const key='at-stago-history-origin', month='at-stago-history-month';
 const bad='/#/trade?country=US&'+key+'=US?invalid&'+key+'=FR';
 const bothBlocked=async()=>{await expect(json).toBeDisabled();await expect(csv).toBeDisabled();};
 await page.goto(bad);
 await expect(status).toContainText('not a reviewed zero');
 await bothBlocked();
 await search.fill('FDA');await search.press('Enter');
 await expect.poll(()=>query().get('q')).toBe('FDA');
 expect(query().getAll(key)).toEqual(['US?invalid','FR']);
 await bothBlocked();
 await jurisdiction.selectOption('');
 await expect.poll(()=>query().has('country')).toBe(false);
 expect(query().getAll(key)).toEqual(['US?invalid','FR']);
 await bothBlocked();
 await form.getByRole('link',{name:'Clear filters',exact:true}).press('Enter');
 await expect.poll(()=>query().has('q')).toBe(false);
 expect(query().getAll(key)).toEqual(['US?invalid','FR']);
 await bothBlocked();
 await page.goBack();await expect.poll(()=>query().get('q')).toBe('FDA');
 await bothBlocked();
 await page.goBack();await expect.poll(()=>query().get('country')).toBe('US');
 await bothBlocked();
 await page.goBack();await expect(page).toHaveURL(bad);
 await expect(status).toContainText('not a reviewed zero');

 // A listed but unreviewed month stays unknown even when a raw unrelated
 // query precedes it. The published-evidence search does not change coverage.
 await page.goto('/#/trade?q=when?why&'+month+'=2021-07');
 await expect(status).toContainText('Activity is unknown, not zero');
 await search.fill('FDA');await search.press('Enter');
 await expect.poll(()=>query().get('q')).toBe('FDA');
 expect(query().get(month)).toBe('2021-07');
 await expect(status).toContainText('Activity is unknown, not zero');
 await bothBlocked();

 // The existing reviewed empty selection remains exportable with identical bytes.
 await page.goto('/#/trade?country=US&'+month+'=2021-06&'+key+'=DE');
 const read=async(button:Locator)=>{const p=page.waitForEvent('download');await button.click();return readFileSync((await(await p).path())!,'utf8');};
 const existing=await read(json), existingCsv=await read(csv);
 expect(existingCsv.split('\r\n').filter(Boolean)).toHaveLength(1);
 const receipt=JSON.parse(existing);
 expect(receipt).toMatchObject({status:'zero-in-reviewed-selection',grouped_row_count:0,archive_line_observations:0,rows:[]});
 await search.fill('FDA');await search.press('Enter');
 await expect.poll(()=>query().get('q')).toBe('FDA');
 expect(await read(json)).toBe(existing);
 expect(await read(csv)).toBe(existingCsv);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

for(const width of [320,1440])test('Trade restores only historical fields from a mixed raw query tail '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const already='at-trade-fda-refusals-sort=record&at-trade-fda-refusals-direction=asc';
 const hidden='at-trade-fda-refusals-search=never&at-atlas-view=workspace&at-stago-history-unrecognized=ghost&geo=FR';
 const start='/#/trade?country=US&'+already+'&q=when?why&at-stago-history-month=2021-07&'+hidden;
 await page.goto(start);
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 const status=h.getByRole('status',{name:'Selected archive coverage'});
 const refusal=page.getByRole('region',{name:'Published FDA refusal records'});
 const refusalSearch=refusal.getByLabel('Search this table',{exact:true});
 const search=page.getByRole('search').getByLabel('Search published evidence');
 const query=()=>{const hash=new URL(page.url()).hash;return new URLSearchParams(hash.slice(hash.indexOf('?')));};
 await expect(refusalSearch).toHaveValue('');
 await expect(status).toContainText('Activity is unknown, not zero');
 await search.fill('FDA');await search.press('Enter');
 await expect.poll(()=>query().get('q')).toBe('FDA');
 expect(query().get('at-stago-history-month')).toBe('2021-07');
 expect(query().get('at-trade-fda-refusals-sort')).toBe('record');
 expect(query().get('at-trade-fda-refusals-direction')).toBe('asc');
 for(const key of ['at-trade-fda-refusals-search','at-atlas-view','at-stago-history-unrecognized','geo']){
  expect(query().has(key),key).toBe(false);
 }
 await expect(refusalSearch).toHaveValue('');
 await expect(status).toContainText('Activity is unknown, not zero');
 await expect(h.getByRole('button',{name:/Export rows and coverage/})).toBeDisabled();
 await expect(h.getByRole('button',{name:/Export filtered aggregate CSV/})).toBeDisabled();
 await page.goBack();
 await expect(page).toHaveURL(start);
 await expect(refusalSearch).toHaveValue('');
 await expect(status).toContainText('Activity is unknown, not zero');
});
