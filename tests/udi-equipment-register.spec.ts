import{expect,test}from'@playwright/test';
import{readdirSync,readFileSync}from'node:fs';

const di='05391521421081',key='615eaf5a-e567-46db-9cb0-291253395b04',labeler='Filter by labeler as filed';
for(const width of [320,1440]){
  test(`unified AccessGUDID exact identity register at ${width}px keeps its own evidence and scope`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',route=>{
      if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
      outbound.push(route.request().url());return route.abort();
    });
    await page.setViewportSize({width,height:850});
    await page.goto('/#/products?country=US');
    const panel=page.getByRole('region',{name:'AccessGUDID equipment and software labels'});
    const query=page.getByRole('search').getByLabel('Search published evidence');
    const list=panel.getByRole('list',{name:'Individual AccessGUDID label records'});
    await expect(panel.getByRole('status')).toHaveText('18 selected label records in view');
    await expect(list.getByRole('listitem')).toHaveCount(18);
    await panel.getByText('Read the checked scope and gaps',{exact:true}).press('Enter');
    await expect(panel).toContainText('including one instrument label corroborated by exact DI');
    await expect(panel).toContainText('1 lead remains held; 3 were previously excluded; 18 were screened by the operator only');
    await expect(panel).toContainText('NLM is not responsible for and does not endorse this application');
    await expect(panel.getByRole('link',{name:'AccessGUDID Terms of Use (new tab)'})).toHaveAttribute('href','https://accessgudid.nlm.nih.gov/terms');
    await expect(panel).toContainText('122 were not assessed for publication');
    await panel.getByLabel(labeler).selectOption('TCOAG IRELAND LIMITED');
    await expect(panel.getByRole('status')).toHaveText('4 selected label records in view');
    await expect(list.getByText(/HEMOSONICS/)).toHaveCount(0);
    await panel.getByLabel(labeler).selectOption('');
    await context.setOffline(true);
    await query.fill(key); await query.press('Enter');
    await expect(page).toHaveURL(new RegExp('q='+key+'&country=US$'));
    const row=panel.getByRole('article',{name:'Destiny MAX Analyzer',exact:true});
    await expect(row).toBeVisible();
    for(const v of [di,key,'M01000','2016-09-12','2026-01-07','TCOAG IRELAND LIMITED','Explicitly null in the original record']){
      await expect(row.getByText(v,{exact:true})).toBeVisible();
    }
    const audit=row.getByText('Audit the original record',{exact:true});
    await audit.press('Space');
    await expect(row).toContainText('same 2,545 bytes');
    await expect(row).toContainText('faefc3c0692b4b980046eaf1de376ab4039173de82a04ce53f36f206754b9a0a');
    await expect(row.getByRole('link',{name:/Open original by public record key/})).toHaveAttribute('href',new RegExp('record_key='+key+'$'));
    await expect(row.getByRole('link',{name:/Open this existing published DI finding/})).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await info.attach('exact approved Destiny record '+width,{body:await row.screenshot(),contentType:'image/png'});
    await query.fill('00000000000000'); await query.press('Enter');
    await expect(panel.getByRole('status')).toHaveText('0 selected label records in view');
    await expect(panel.getByRole('article')).toHaveCount(0);
    await page.goBack();
    await expect(query).toHaveValue(key);
    await expect(row).toBeVisible();
    await query.fill('03607450000030'); await query.press('Enter');
    const published=panel.getByRole('link',{name:'Open this existing published DI finding'});
    await expect(published).toBeVisible();
    await published.press('Enter');
    await expect(page).toHaveURL(/record=gudid-03607450000030$/);
    await expect(page.getByRole('heading',{name:'AccessGUDID device identity'})).toBeVisible();
    await page.goBack();
    await expect(published).toBeVisible();
    expect(outbound).toEqual([]);
  });
}

test('packaged registry excludes raw and rejected receipts, canonical release bytes are unchanged',()=>{
  const distFiles=readdirSync('dist',{recursive:true}).map(String);
  const js=distFiles.filter(p=>p.endsWith('.js')).map(p=>readFileSync('dist/'+p,'utf8')).join('');
  expect(distFiles.some(p=>/\.(zip|txt)$/.test(p))).toBe(false);
  expect(js).toContain(di);
  for(const marker of ['historical_capture','843299860ffeb085cc008f49c1574a1d97acd2b81b65bf72a36bd0226c958163',
    'held_review_lead','deviceHCTP','primary record id for unreviewed',
    'fdaHostedManufacturerReportedDeviceFields','previouslyApprovedPairsUnchanged','19321672'])
    expect(js).not.toContain(marker);
  expect(readFileSync('dist/data/release.json')).toEqual(readFileSync('public/data/release.json'));
});

for(const width of [320,1440])test('existing canonical equipment public-key proof is exact and available offline '+width,async({page,context})=>{
 const outbound:string[]=[];
 await context.route('**/*',r=>{
  if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
  outbound.push(r.request().url());return r.abort();
 });
 await page.setViewportSize({width,height:900});
 await page.goto('/#/products?country=US');
 const panel=page.getByRole('region',{name:'AccessGUDID equipment and software labels'});
 const search=page.getByRole('search').getByLabel('Search published evidence');
 await expect(panel.getByRole('status')).toHaveText('18 selected label records in view');
 await context.setOffline(true);
 const known=[
  ['03607450589900','e3cceeea-2c45-4ce7-9b7b-feb99bb9ca4b','58990','2,537'],
  ['03607450590265','d6ff690a-4515-4d03-93c8-3e084dcccd9f','59026','2,860'],
  ['03607450590135','c16c4828-7b0c-4239-8162-085c94c8c963','59013','2,804'],
  ['03607450581041','9449a7e5-6de9-4029-899b-c844c0166d14','58104','2,640'],
 ];
 for(const [di,recordKey,model,bytes] of known){
  await search.fill(di);await search.press('Enter');
  await expect(panel.getByRole('status')).toHaveText('1 selected label record in view');
  const row=panel.getByRole('article');
  await expect(row.getByText(model,{exact:true})).toBeVisible();
  await expect(row.getByRole('link',{name:'Open this existing published DI finding'})).toHaveAttribute('href',new RegExp('record=gudid-'+di+'$'));
  await row.getByText('Audit the original record',{exact:true}).press('Space');
  await expect(row.getByText('gudid.device.publicDeviceRecordKey',{exact:true})).toBeVisible();
  await expect(row).toContainText('Both exact selectors returned the same '+bytes+' bytes. The published finding still pins the primary DI capture.');
  await expect(row.getByRole('link',{name:'Open original by public record key (new tab)'}))
   .toHaveAttribute('href','https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?record_key='+recordKey);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
 await search.fill('03607450590272');await search.press('Enter');
 const alias=panel.getByRole('article');
 await expect(alias).toContainText('with cap piercing option');
 await alias.getByText('Audit the original record',{exact:true}).press('Space');
 await expect(alias.getByRole('link',{name:'Open original by public record key (new tab)'})).toHaveCount(0);
 await expect(alias.getByText('Public record-key locator',{exact:true})).toHaveCount(0);
 await expect(alias).toContainText('Original returned by the primary DI selector is pinned in the published record');
 expect(outbound).toEqual([]);
});

for(const width of [320,1440])test('exact supporting instrument keeps FDA-reported scope separate from the NLM label '+width,async({page,context},info)=>{
 const di='03607450589788',key='791154e7-f8f0-4a55-b811-bdbdeb55dc75';
 const outbound:string[]=[],errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await context.route('**/*',r=>{
  if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
  outbound.push(r.request().url());return r.abort();
 });
 await page.setViewportSize({width,height:850});
 await page.goto('/#/products?q='+di+'&country=US');
 const panel=page.getByRole('region',{name:'AccessGUDID equipment and software labels'});
 const row=panel.getByRole('article',{name:'STA-R Evolution® Expert Series',exact:true});
 await expect(row).toBeVisible();
 await context.setOffline(true);
 for(const v of [di,key,'58978','2016-09-15','2022-09-16','DIAGNOSTICA STAGO','Explicitly null in the original record'])
  await expect(row.getByText(v,{exact:true})).toBeVisible();
 await expect(row.getByRole('link',{name:'Open this existing published DI finding'})).toHaveCount(0);
 await row.getByText('Why this label is included as instrument evidence',{exact:true}).press('Space');
 await expect(row).toContainText('An FDA-hosted manufacturer report describes an instrument for this exact primary DI.');
 await expect(row).toContainText('Device Information: UDI-Device Identifier and Device Model Number');
 await expect(row).not.toContainText('Device Catalogue Number');
 await row.getByText('Audit the original record',{exact:true}).press('Space');
 await expect(row).toContainText('Both exact selectors returned the same 2,768 bytes.');
 await expect(row.getByRole('link',{name:'Open original by public record key (new tab)'})).toHaveAttribute('href',new RegExp('record_key='+key+'$'));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await info.attach('exact instrument source '+width,{body:await row.screenshot(),contentType:'image/png'});
 const graph=page.getByRole('region',{name:'Product identity and registration evidence'});
 await graph.getByRole('button',{name:/Additional U.S. device IDs/}).click();
 await graph.getByRole('link',{name:'Read source details for '+di}).click();
 await expect(graph.getByRole('article')).toContainText('Instrument scope is supported by an FDA-hosted manufacturer report');
 await graph.getByRole('link',{name:'Open the full country reader for this identifier'}).click();
 await expect(row).toBeVisible();
 const query=page.getByRole('search').getByLabel('Search published evidence');
 await query.fill(key);await query.press('Enter');
 await expect(row).toBeVisible();
 await query.fill(di.slice(0,-1));await query.press('Enter');
 await expect(row).toHaveCount(0);
 await page.goBack();await expect(row).toBeVisible();
 expect(outbound).toEqual([]);
 expect(errors).toEqual([]);
});
