import {test,expect,type Page} from '@playwright/test';

const market='#/market?view=companies&period=2026-10';
const org='#/organization';
const releasePath='**/data/release.json?*';
const evidenceHash=/^[a-f0-9]{64}$/;
const table=(page:Page)=>page.locator('.market-table-scroll tbody tr');
const search=(page:Page)=>page.getByRole('search');
const loading=(page:Page)=>page.getByRole('status').filter({hasText:'Loading the documented public release'});
const error=(page:Page)=>page.getByRole('alert').filter({hasText:'The evidence release could not be loaded'});
const go=(page:Page,hash:string)=>page.evaluate(hash=>{location.hash=hash;},hash);

for(const width of [320,1440])test(`direct Market loads only its own pinned data until Organization is entered at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  const dataRequests:string[]=[];
  page.on('request',request=>{
    const url=new URL(request.url());
    if(url.pathname.includes('/data/'))dataRequests.push(url.pathname.split('/').at(-1)!);
  });
  let pin:string|null=null;
  let resume!:()=>void;
  const hold=new Promise<void>(resolve=>{resume=resolve;});
  await page.route(releasePath,async route=>{
    pin=new URL(route.request().url()).searchParams.get('v');
    await hold;
    await route.continue();
  });
  try{
    await page.goto('/'+market);
    await expect(table(page)).toHaveCount(40);
    expect([...dataRequests].sort()).toEqual(['market-2026-10.json','market-index.json']);

    await go(page,org);
    await expect(loading(page)).toBeVisible();
    await expect.poll(()=>pin).toMatch(evidenceHash);
    await expect(search(page)).toHaveCount(0);
    expect(dataRequests.filter(file=>file==='release.json')).toHaveLength(1);

    // Stay on the same document and leave while the canonical fetch is pending.
    // Returning must reuse that very request, not abort and restart it.
    await page.goBack();
    await expect(page).toHaveURL('/'+market);
    await expect(table(page)).toHaveCount(40);
    await page.goForward();
    await expect(page).toHaveURL('/'+org);
    await expect(loading(page)).toBeVisible();
    resume();
    await expect(search(page)).toBeVisible();
    expect(dataRequests.filter(file=>file==='release.json')).toHaveLength(1);
  }finally{resume();}
});

test('Organization keeps the original canonical loading, validation, explicit retry and warm Back',async({page})=>{
  const pins:(string|null)[]=[];
  await page.route(releasePath,async route=>{
    pins.push(new URL(route.request().url()).searchParams.get('v'));
    // An HTTP-successful but invalid body must not be admitted.
    if(pins.length===1)await route.fulfill({status:200,contentType:'application/json',body:'{}'});
    else await route.continue();
  });

  await page.goto('/'+org);
  await expect(error(page)).toBeVisible();
  await expect(search(page)).toHaveCount(0);
  expect(pins).toHaveLength(1);

  await go(page,market);
  await expect(table(page)).toHaveCount(40);
  await expect(error(page)).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL('/'+org);
  await expect(error(page)).toBeVisible();
  expect(pins).toHaveLength(1);

  await page.getByRole('button',{name:'Try again',exact:true}).click();
  await expect(search(page)).toBeVisible();
  await expect(error(page)).toHaveCount(0);
  expect(pins).toHaveLength(2);
  expect(pins[0]).toMatch(evidenceHash);
  expect(pins[1]).toBe(pins[0]);

  await go(page,market);
  await expect(table(page)).toHaveCount(40);
  await page.goBack();
  await expect(page).toHaveURL('/'+org);
  await expect(search(page)).toBeVisible();
  await expect(loading(page)).toHaveCount(0);
  expect(pins).toHaveLength(2);
});
