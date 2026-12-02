import {expect,test} from '@playwright/test';

test('read the exact FDA facility snapshot and unresolved keys at 320px without FDA calls',async({page})=>{
  const outbound:string[]=[];
  await page.setViewportSize({width:320,height:820});
  await page.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    outbound.push(route.request().url());
    return route.abort();
  });
  await page.goto('/#/organization?country=US');
  const listUrl=page.url();
  const search=page.getByRole('search').getByLabel('Search published evidence');
  const jurisdiction=page.getByRole('search').getByLabel('Evidence jurisdiction');
  await expect(search).toHaveValue('');
  await expect(jurisdiction).toHaveValue('US');
  const reader=page.getByRole('region',{name:'FDA facility address records'});
  const list=reader.getByRole('list',{name:'FDA establishment IDs in view'});
  await expect(list.getByRole('listitem')).toHaveCount(9);
  const french=list.getByRole('link',{name:/3001573851/});
  await french.focus();
  await french.press('Enter');
  const detail=reader.getByRole('article',{name:'Diagnostica Stago - Gennevilliers'});
  await expect(detail).toBeFocused();
  await expect(page).toHaveURL(/record=fda-facility-3001573851/);
  for(const text of ['8043723','125 avenue Louis Roche','2027','Registration.txt, record 29207 (header included)']){
    await expect(detail.getByText(text,{exact:true})).toBeVisible();
  }
  await expect(detail.locator(':scope > dl').getByText('2026-11-30',{exact:true})).toBeVisible();
  await expect(detail.getByText(/One returned device-listing record/)).toBeVisible();
  await detail.getByText('Show FDA source archive fingerprint',{exact:true}).click();
  await expect(detail.locator(':scope > details').getByText('6b6f3f62e4cbb101bf6d52a90087dbeb6314138e4de4dd7a58c75dbde5976cfd',{exact:true})).toBeVisible();
  await expect(detail.getByRole('link',{name:/Open FDA registration ZIP/})).toHaveAttribute('href',/premarket\/ftparea\/Registration\.zip$/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const detailUrl=page.url();
  const historyEntry=()=>page.evaluate(()=>({length:history.length,state:history.state}));
  const beforeReload=await historyEntry();
  // Playwright's Firefox page.reload() can add a same-URL navigation rather than
  // reload the current hash entry. Exercise a real document reload and verify it.
  await Promise.all([
    page.waitForEvent('load'),
    page.evaluate(()=>{setTimeout(()=>location.reload(),0);}),
  ]);
  expect(await page.evaluate(()=>(performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming).type)).toBe('reload');
  await expect(page).toHaveURL(detailUrl);
  await expect(detail).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(jurisdiction).toHaveValue('US');
  expect(await historyEntry()).toEqual(beforeReload);
  await page.goBack();
  await expect(page).toHaveURL(listUrl);
  await expect(detail).toHaveCount(0);
  await expect(list.getByRole('listitem')).toHaveCount(9);
  await expect(search).toHaveValue('');
  await expect(jurisdiction).toHaveValue('US');
  await expect(french).toBeFocused();
  await list.getByRole('link',{name:/3009022753/}).click();
  const missing=reader.getByRole('article',{name:'Unresolved in this snapshot'});
  await expect(missing).toBeVisible();
  await expect(missing.getByText(/does not show that the facility is unregistered/)).toBeVisible();
  await expect(missing.getByText(/Facility address as filed|IDA BUSINESS PARK|3008386529/)).toHaveCount(0);
  await missing.getByRole('link',{name:'Close facility detail'}).click();
  await expect(list.getByRole('listitem')).toHaveCount(9);
  await page.goto('/#/organization?country=FR&record=fda-facility-3001573851');
  await expect(page.getByText(/This evidence record is unavailable/)).toBeVisible();
  await expect(reader).toHaveCount(0);
  expect(outbound).toEqual([]);
});
