import {expect,test} from '@playwright/test';
import {readdirSync,readFileSync} from 'node:fs';

test('exact facility listing evidence stays within filtered Organization and needs no FDA access',async({page},testInfo)=>{
  const outbound:string[]=[];
  await page.setViewportSize({width:320,height:840});
  await page.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    outbound.push(route.request().url());
    return route.abort();
  });
  await page.goto('/#/organization?country=US');
  const facility=page.getByRole('region',{name:'FDA facility address records'});
  await facility.getByRole('link',{name:/2245451/}).click();
  const scope=facility.getByRole('region',{name:'FDA device listings: selected equipment'});
  await expect(scope).toBeVisible();
  await expect(scope.getByText(/12 ordinary-equipment listing records and 23 proprietary-name records as filed, representing 15 distinct/)).toBeVisible();
  const summary=scope.getByText('Read 12 FDA equipment listing records',{exact:true});
  await summary.focus();
  await summary.press('Enter');
  const list=scope.getByRole('list',{name:'Selected FDA equipment listings'});
  await expect(list.locator(':scope > li')).toHaveCount(12);
  await expect(scope.getByText(/117 exact listing links.*129 linked product-code rows/)).toBeVisible();
  await expect(scope.getByText(/105 listing records are outside/)).toBeVisible();
  await expect(scope.getByText(/do not establish FDA approval/)).toBeVisible();
  await list.getByText('FDA listing 847001: STA R Max 3',{exact:true}).click();
  const record=list.getByRole('list',{name:'Proprietary name rows'});
  for(const text of ['STA R Max 3','STA Compact MAX 3','Listing_Proprietary_Name.txt record']){
    await expect(record.getByText(text,{exact:text!=='Listing_Proprietary_Name.txt record'}).first()).toBeVisible();
  }
  await expect(list.getByText('registration_listing.txt record 206954; Listing_PCD.txt record 318807',{exact:true})).toBeVisible();
  await scope.getByText('Show four FDA archive fingerprints and links',{exact:true}).click();
  await expect(scope.getByRole('link',{name:/FDA .*\.txt ZIP/})).toHaveCount(4);
  await expect(scope.getByText('c0d406095edf807d4891f2e635ed1fad4b71ec31d65a9bf1a5930def65536d0e',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await testInfo.attach("selected FDA equipment at 320px",{body:await scope.screenshot(),contentType:"image/png"});
  await expect(page).toHaveURL(/country=US&record=fda-facility-2245451/);
  await page.reload();
  await expect(scope).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/organization\?country=US$/);
  await expect(scope).toHaveCount(0);
  await facility.getByRole('link',{name:/3003565434/}).click();
  await expect(scope).toHaveCount(0);
  expect(outbound).toEqual([]);
});

for(const fixture of [
  {width:320,hei:820,fei:'3001573851',query:'Gennevilliers',n:7,labels:7,strings:4,
    id:'882053',title:'STA R Max',file:'1626399463',reg:'79431',addressRow:29207,rows:[225451,95063],total:11,notThis:'254064'},
  {width:1440,hei:900,fei:'3003943960',query:'Lemgo',n:4,labels:4,strings:4,
    id:'254064',title:'KC1 Delta',file:'1773037061',reg:'117876',addressRow:1413,rows:[28751,87464],total:4,notThis:'882053'}
]){
  test(`selected FDA equipment at FEI ${fixture.fei}, ${fixture.width}px, with scoped search and history`,async({page,context},testInfo)=>{
    const outbound:string[]=[];
    await context.route('**/*',route=>{
      if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
      outbound.push(route.request().url()); return route.abort();
    });
    await page.setViewportSize({width:fixture.width,height:fixture.hei});
    await page.goto('/#/organization?country=US');
    const search=page.getByRole('search').getByLabel('Search published evidence');
    await search.fill(fixture.query);
    await search.press('Enter');
    const reader=page.getByRole('region',{name:'FDA facility address records'});
    const opener=reader.getByRole('link',{name:new RegExp(fixture.fei)});
    const scope=reader.getByRole('region',{name:'FDA device listings: selected equipment'});
    await expect(opener).toBeVisible();
    await expect(scope).toHaveCount(0);
    await opener.focus();
    await opener.press('Enter');
    await expect(reader.getByRole('article')).toBeFocused();
    await expect(scope).toContainText(`${fixture.n} ordinary-equipment listing records and ${fixture.labels} proprietary-name records as filed, representing ${fixture.strings} distinct name strings`);
    await expect(scope).toContainText('Neither count is a product count');
    await expect(page).toHaveURL(new RegExp(`q=${fixture.query}&country=US&record=fda-facility-${fixture.fei}$`));
    const disclosure=scope.getByText(`Read ${fixture.n} FDA equipment listing records`,{exact:true});
    await disclosure.focus(); await disclosure.press('Enter');
    await expect(scope).toContainText(`${fixture.total} exact listing links for this registration key`);
    await expect(scope).toContainText('not a statement about current listings');
    await expect(scope).toContainText('do not establish FDA approval');
    for(const day of ['2026-11-30','2026-12-01']){
      await expect(scope.locator(`time[datetime="${day}"]`)).toBeVisible();
    }
    const list=scope.getByRole('list',{name:'Selected FDA equipment listings'});
    await expect(list.locator(':scope > li')).toHaveCount(fixture.n);
    await expect(list.getByText(new RegExp(fixture.notThis))).toHaveCount(0);
    const selectedLabel=`FDA listing ${fixture.id}: ${fixture.title}`;
    const selectedRow=list.locator(':scope > li').filter({has:page.getByText(selectedLabel,{exact:true})});
    await selectedRow.getByText(selectedLabel,{exact:true}).press('Enter');
    await expect(selectedRow.getByText(fixture.file,{exact:true})).toBeVisible();
    await expect(selectedRow.getByText(fixture.reg,{exact:true})).toBeVisible();
    await expect(selectedRow.getByText(`registration_listing.txt record ${fixture.rows[0]}; Listing_PCD.txt record ${fixture.rows[1]}`,{exact:true})).toBeVisible();
    await expect(selectedRow.getByRole('list',{name:'Proprietary name rows'}).getByText(fixture.title,{exact:true})).toBeVisible();
    await scope.getByText('Show four FDA archive fingerprints and links',{exact:true}).click();
    await expect(scope).toContainText(`Facility anchor: Registration.txt record ${fixture.addressRow} (header included)`);
    await expect(scope.getByRole('link',{name:/FDA .*\.txt ZIP/})).toHaveCount(4);
    await expect(scope).toContainText('6b6f3f62e4cbb101bf6d52a90087dbeb6314138e4de4dd7a58c75dbde5976cfd');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(fixture.width);
    await testInfo.attach(`selected equipment at ${fixture.width}px`,{body:await scope.screenshot(),contentType:'image/png'});
    await page.reload();
    await expect(scope).toBeVisible();
    await page.goBack();
    await expect(opener).toBeFocused();
    await expect(page.getByRole('search').getByLabel('Search published evidence')).toHaveValue(fixture.query);
    await expect(scope).toHaveCount(0);
    await page.goForward();
    await expect(scope).toBeVisible();
    await page.goto('/#/organization?country=US&record=fda-facility-3003565434');
    await expect(reader.getByRole('article',{name:'Diagnostica Stago - Taverny'})).toBeVisible();
    await expect(scope).toHaveCount(0);
    await page.goto('/#/organization?country=US&record=fda-facility-3009022753');
    await expect(reader.getByRole('article',{name:'Unresolved in this snapshot'})).toBeVisible();
    await expect(scope).toHaveCount(0);
    await page.goto(`/#/organization?country=FR&record=fda-facility-${fixture.fei}`);
    await expect(page.getByText(/This evidence record is unavailable/)).toBeVisible();
    await expect(scope).toHaveCount(0);
    expect(outbound).toEqual([]);
  });
}

test('production package contains only the selected display evidence, not archive files or mutated release bytes',()=>{
  const files=readdirSync('dist',{recursive:true}).map(String);
  const js=files.filter(path=>path.endsWith('.js')).map(path=>readFileSync('dist/'+path,'utf8')).join('');
  expect(js).toContain('1626399463');
  expect(js).toContain('1773037061');
  // Ordinal 35 was held when this assertion was introduced. The separately reviewed
  // exact AccessGUDID label permits only its public key and documented selector.
  const reviewedKey='791154e7-f8f0-4a55-b811-bdbdeb55dc75';
  const contextCount=(name:string,value:string)=>{
    const quoted=JSON.stringify(value), plain=JSON.stringify(name)+':'+quoted;
    const forms=[name+':'+quoted,plain,JSON.stringify(plain).slice(1,-1)];
    return forms.reduce((n,form)=>n+js.split(form).length-1,0);
  };
  expect(contextCount('publicDeviceRecordKey',reviewedKey)).toBe(1);
  const selector='https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?record_key='+reviewedKey;
  expect(contextCount('keyUrl',selector)).toBe(1);
  expect(js.split(reviewedKey).length-1).toBe(2); // no occurrences outside those exact contexts
  // The separately scoped ordinal 16 still lacks admissible ordinary-equipment evidence.
  expect(js).not.toContain('64ec3bc5-95be-4507-bb2f-e60bf9a39b7c');
  for(const rawReceiptField of ['fdaHostedManufacturerReportedDeviceFields','previouslyApprovedPairsUnchanged'])
    expect(js).not.toContain(rawReceiptField);
  expect(files.some(path=>/\.(zip|txt)$/i.test(path))).toBe(false);
  expect(readFileSync('dist/data/release.json')).toEqual(readFileSync('public/data/release.json'));
});
