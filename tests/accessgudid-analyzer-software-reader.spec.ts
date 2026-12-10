import {expect,test} from '@playwright/test';

const scope='AccessGUDID equipment and software labels';
const brand='Quantra QPlus System';
const rows=[
  ['00850003761039','5f0f1bbe-1ce6-4c9a-a6c7-ee33cf69ab80','analyzer','HS-002','Explicitly null in the original record','2019-04-24','2, dated 2020-09-29','255733fb7ba79afcadf954ee20de377def58a5fcf044f5c4f5d4b89a63e98b76'],
  ['00850003761107','1dbed37e-118f-4610-8af3-060cf7af7255','desktop viewer software','KT-0039','KT-0039','2021-02-11','2, dated 2026-06-11','4383a3d35483613474d6fae0196bd71edee88b1631a6b32d9445c05c74487a0f'],
] as const;
const href=(q:string,page='products')=>'/#/'+page+'?'+new URLSearchParams({q,country:'US'});

for(const width of [1440,320]){
  test(`${width}px exact analyzer and software label cards are separate, keyboard-readable and offline`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      if(new URL(r.request().url()).origin==='http://127.0.0.1:4173')return r.continue();
      outbound.push(r.request().url());return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto(href(brand));
    const panel=page.getByRole('region',{name:scope});
    const cards=panel.getByRole('article');
    const status=panel.getByRole('status');
    const query=page.getByLabel('Search published evidence');
    await expect(status).toHaveText('2 selected label records in view');
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toHaveAccessibleName(brand+' · analyzer');
    await expect(cards.last()).toHaveAccessibleName(brand+' · desktop viewer software');
    await expect(panel).not.toContainText('Quantra Hemostasis Analyzer');
    await expect(panel).not.toContainText('Quantra Desktop Remote Viewer');

    await context.setOffline(true);
    for(const [di,key,kind,model,catalog,published,version,digest] of rows){
      await query.fill(kind==='analyzer'?di:key);
      await query.press('Enter');
      await expect(page).toHaveURL(href(kind==='analyzer'?di:key));
      await expect(status).toHaveText('1 selected label record in view');
      await expect(cards).toHaveCount(1);
      const card=panel.getByRole('article',{name:brand+' · '+kind,exact:true});
      const value=(s:string)=>card.getByText(s,{exact:true}).and(card.locator('dt')).locator('xpath=following-sibling::dd[1]');
      await expect(value('Primary DI')).toHaveText(di);
      await expect(value('Public record key')).toHaveText(key);
      await expect(value('Labeler name as filed')).toHaveText('HEMOSONICS, LLC');
      await expect(value('Labeler name as filed').getByRole('link')).toHaveCount(0);
      await expect(value('Version or model text as filed')).toHaveText(model);
      await expect(value('Catalogue number')).toHaveText(catalog);
      await expect(value('Catalogue number').getByRole('link')).toHaveCount(0);
      await expect(value('Device publication date')).toHaveText(published);
      await expect(value('Public version')).toHaveText(version);
      await expect(card).toContainText('does not link this record to another label or show compatibility');
      await expect(card).toContainText('These dates do not show authorization, availability, or trade');
      const audit=card.getByText('Audit the original record',{exact:true});
      await audit.focus();
      await audit.press('Space');
      await expect(audit).toBeFocused();
      await expect(value('Original SHA-256')).toHaveText(digest);
      await expect(card.getByRole('link',{name:'Open original by primary DI (new tab)'})).toHaveAttribute('href','https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di);
      await expect(card.getByRole('link',{name:'Open original by public record key (new tab)'})).toHaveAttribute('href','https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?record_key='+key);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await card.screenshot({path:info.outputPath(`accessgudid-${di}-${width}.png`)});
    }

    const alias='HEMOSONICS LLC';
    await query.fill(alias);
    await query.press('Enter');
    await expect(page).toHaveURL(href(alias));
    await expect(status).toHaveText('0 selected label records in view');
    await page.goBack();
    await expect(page).toHaveURL(href(rows[1][1]));
    await expect(query).toHaveValue(rows[1][1]);
    await expect(cards.first()).toHaveAccessibleName(brand+' · desktop viewer software');
    await page.goForward();
    await expect(page).toHaveURL(href(alias));
    await expect(cards).toHaveCount(0);

    await query.fill(rows[0][0]);
    await query.press('Enter');
    await expect(page).toHaveURL(href(rows[0][0]));
    const evidence=page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Evidence & coverage',exact:true});
    await evidence.press('Enter');
    await expect(page).toHaveURL(href(rows[0][0],'evidence'));
    await expect(panel).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
    await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
    expect(outbound).toEqual([]);
  });
}

test('bundle includes reviewed administrative projection but not full #154 receipt, raw fields or alternate decisions',async({page,context})=>{
  const asset:string[]=[];
  await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.hostname!=='127.0.0.1')return route.abort();
    if(/^\/assets\/index-[\w-]+\.js$/.test(u.pathname))asset.push(u.pathname);
    return route.continue();
  });
  await page.goto(href(rows[0][0]));
  await expect(page.getByRole('region',{name:scope})).toBeVisible();
  expect(asset).toHaveLength(1);
  const js=await (await page.request.get(asset[0])).text();
  expect(js).toContain(rows[0][7]);
  expect(js).toContain(rows[1][7]);
  // #301 separately admits exactly one FDA registration label from a pinned
  // public listing export, not the held alternate AccessGUDID label record.
  const label=JSON.stringify("Quantra Desktop Remote Viewer");
  const plain=JSON.stringify("label")+":"+label;
  // Vite may emit a large JSON module as a JSON.parse string literal rather
  // than an object expression. Recognize exactly one field in either form.
  const allowedForms=[`label:${label}`,plain,JSON.stringify(plain).slice(1,-1)];
  const matchingForms=allowedForms.filter(form=>js.includes(form));
  expect(matchingForms).toHaveLength(1);
  const allowedListing=matchingForms[0];
  expect(js.split(allowedListing).length-1).toBe(1);
  const outsideListing=js.replace(allowedListing,'[reviewed listing label]');
  // The separate EUDAMED cross-register panel admits one reviewed factual
  // tuple for this DI. No other copy of the DI or AccessGUDID raw fields may
  // ride in the bundle, including in that panel's source-only audit receipt.
  const projection=JSON.stringify(['10850003761043','KT-0012','Cleaning Cartridge','a914f6d6-53fc-4405-a98f-29dc8c32b4f8',true]);
  const minified=projection.replace(/,true\]$/,',!0]');
  const candidates=[projection,minified,JSON.stringify(projection).slice(1,-1)];
  const allowedComparisons=candidates.filter(form=>outsideListing.includes(form));
  expect(allowedComparisons).toHaveLength(1);
  expect(outsideListing.split(allowedComparisons[0]).length-1).toBe(1);
  const outsideReviewed=outsideListing.replace(allowedComparisons[0],'[reviewed EUDAMED comparison]');
  for(const s of ['b303edfdb542eacb197c8652a88601c2e2fab2c442c78580462dd5cf54d6a92b',
    'af0006ed4ca590c7b29d47cbdbdf5df808d5a66e70e73d9cd17364b92e0f5c73',
    'bac07a52-1b4e-45d4-9a95-b787faafe5ae','Quantra Cleaning Cartridge'])
    expect(js.includes(s),'source-only receipt field: '+s).toBe(false);
  for(const s of ['accessgudid-exact-analyzer-and-software-labels-v1','unconfirmedControl','843299860ffeb085cc008f49c1574a1d97acd2b81b65bf72a36bd0226c958163',
    'deviceDescription:"Quantra Hemostasis Analyzer"','Quantra Desktop Remote Viewer','10850003761043','64ec3bc5-95be-4507-bb2f-e60bf9a39b7c'])
    expect(outsideReviewed.includes(s),'excluded outside the exact reviewed projections: '+s).toBe(false);
});
