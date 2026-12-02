import {expect,test} from '@playwright/test';
import type {BrowserContext} from '@playwright/test';
import {readFile} from 'node:fs/promises';

async function localOnly(context:BrowserContext){
  const external:string[]=[],local:string[]=[];
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1'){local.push(url.pathname);return route.continue();}
    external.push(url.href);return route.abort();
  });
  return {external,local};
}

test('all four exact AccessGUDID equipment records show the missing catalogue field at 320px offline',async({page,context})=>{
  const {external,local}=await localOnly(context);
  await page.setViewportSize({width:320,height:880});
  await page.goto('/#/products?q=STA+R+Max%C2%AE&country=US');
  const scope=page.getByRole('region',{name:'Findings you can verify'});
  const form=page.getByRole('search');
  const q=form.getByLabel('Search published evidence');
  const lookup=(di:string)=>scope.locator(`a[data-finding-opener="finding:gudid-${di}"]`);
  const pairs=[
    ['STA R Max® 59026','03607450590265','59026','2018-10-30','2023-08-02','3'],
    ['STA R Max® 59013','03607450590135','59013','2016-09-15','2022-09-16','4'],
    ['STA Compact Max® 58990','03607450589900','58990','2016-09-15','2024-01-22','5'],
    ['STA Satellite® 58104','03607450581041','58104','2016-09-15','2022-09-16','4'],
  ];
  await expect(lookup(pairs[0][1])).toBeVisible();
  await expect(lookup(pairs[1][1])).toBeVisible();
  const asset=local.find(p=>/^\/assets\/index-[\w-]+\.js$/.test(p));
  expect(asset).toBeTruthy();
  const js=await (await page.request.get(asset!)).text();
  expect(js).not.toContain('candidateRowsInPinnedIndex');
  expect(js).not.toContain('record_key=e3cceeea-2c45-4ce7-9b7b-feb99bb9ca4b');
  await context.setOffline(true);
  for(const [n,[title,di,model,published,versionDate,version]] of pairs.entries()){
    if(n>=2){await q.fill(di);await q.press('Enter');}
    const opener=lookup(di);
    await expect(opener).toBeVisible();
    const current=new URL(page.url()).hash;
    await opener.focus();
    await opener.press('Enter');
    await expect(page).toHaveURL(new RegExp('record=gudid-'+di+'$'));
    const detail=page.getByRole('article',{name:title,exact:true});
    await expect(detail).toBeFocused();
    const described=(label:string)=>detail.getByText(label,{exact:true}).and(detail.locator('dt')).locator('xpath=following-sibling::dd[1]');
    await expect(described('Catalogue number in this record')).toHaveText('Not supplied in this record');
    await expect(described('Primary device identifier (DI)')).toHaveText(di);
    await expect(described('Version or model')).toHaveText(model);
    await expect(described('Device publication date')).toHaveText(published);
    await expect(described('Public version date')).toHaveText(versionDate);
    await expect(described('Public version number')).toHaveText(version);
    await expect(described('Reviewed / retrieved')).toHaveText('2026-12-02');
    await expect(described('Original capture SHA-256')).toHaveText(/^[0-9a-f]{64}$/);
    await expect(detail).toContainText('The version/model field is not a catalogue reference.');
    await expect(detail).toContainText('NLM is not responsible for, and does not endorse, this application.');
    await expect(detail.getByRole('link',{name:'Open original source (new tab)'}))
      .toHaveAttribute('href','https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di);
    await expect(detail.getByRole('heading',{name:/Same catalogue/})).toHaveCount(0);
    await expect(detail.getByRole('link',{name:/STA R Max® 59(?:026|013)/})).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.goBack();
    await expect(opener).toBeFocused();
    expect(new URL(page.url()).hash).toBe(current);
  }
  await form.getByLabel('Evidence jurisdiction').selectOption('VN');
  await expect(lookup(pairs[3][1])).toHaveCount(0);
  await page.goBack();
  await expect(lookup(pairs[3][1])).toBeVisible();
  expect(external).toEqual([]);
  expect(local.every(p=>p==='/'||p==='/data/release.json'||/^\/assets\/index-[\w-]+\.(?:css|js)$/.test(p))).toBe(true);
});

test('new equipment exports stay scoped canonical evidence metadata, not a model-to-REF table',async({page,context})=>{
  const {external}=await localOnly(context);
  await page.setViewportSize({width:320,height:860});
  await page.goto('/#/evidence?q=STA+R+Max%C2%AE&country=US');
  const panel=page.getByRole('region',{name:'Download evidence in view'});
  await expect(panel).toContainText('4 findings available to download.');
  const [file]=await Promise.all([page.waitForEvent('download'),panel.getByRole('button',{name:'Download JSON'}).click()]);
  const payload=JSON.parse(await readFile((await file.path())!,'utf8'));
  expect(payload.row_count).toBe(4);
  expect(payload.rows.map((r:{claim_id:string})=>r.claim_id)).toEqual(['gudid-03607450590265','gudid-03607450590135','gudid-03607450590104','gudid-03607450590272']);
  for(const row of payload.rows){
    expect(row.reported_grain).toBe('AccessGUDID primary DI');
    expect(row.evidence_route).toBe('#/evidence?country=US&record='+row.claim_id);
    expect(row).not.toHaveProperty('udiScope');
    expect(row).not.toHaveProperty('catalogNumber');
    expect(row).not.toHaveProperty('model');
  }
  const [csvFile]=await Promise.all([page.waitForEvent('download'),panel.getByRole('button',{name:'Download CSV'}).click()]);
  const csv=await readFile((await csvFile.path())!,'utf8');
  expect(csv).toContain('gudid-03607450590265');
  expect(csv).toContain('gudid-03607450590135');
  expect(csv).not.toMatch(/"59026"|"59013"|"59010"|"59027"|catalogNumber|udiScope/);
  await page.getByRole('search').getByLabel('Evidence jurisdiction').selectOption('VN');
  await expect(panel.getByRole('button',{name:'Download JSON'})).toBeDisabled();
  expect(external).toEqual([]);
});
