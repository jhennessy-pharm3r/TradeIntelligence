import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

for(const fixture of [
  {width:320,q:'1/2294393',country:'IT',label:'Italy',entry:'View Italy Ministry of Health instrument register records',
   reader:'Italy Ministry of Health instrument register records',count:'1 of 10 reviewed type-and-identifier records matches this search.',locators:['1/2294393'],notThis:''},
  {width:1440,q:'STA Compact Max',country:'BR',label:'Brazil',entry:'View Brazil supporting equipment evidence',
   reader:'Brazil supporting equipment evidence',count:'2 of 12 reviewed registration rows match this search.',locators:['80102511327','81457600070'],notThis:'81457600063'},
]){
  test(`unified regulator coverage preserves exact filtering and native history at ${fixture.width}px`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
      outbound.push(r.request().url());return r.abort();
    });
    await page.setViewportSize({width:fixture.width,height:840});
    await page.goto('/#/products');
    const nav=page.getByRole('region',{name:'Equipment records by regulator',exact:true});
    const cards=nav.getByRole('list',{name:'Reviewed source registers'});
    const listItems=cards.locator(':scope > li');
    await expect(listItems).toHaveCount(4);
    for(const grain of ['12 reviewed licence–device records','12 reviewed registration rows','10 reviewed type-and-identifier records','6 reviewed licence IDs']){
      await expect(cards.getByText(new RegExp(grain))).toBeVisible();
    }
    await expect(nav).toContainText('Canada shows source records for the same published licence–device pairs, not additional findings.');
    await expect(nav).toContainText('Brazil, Italy and Taiwan have separate supporting Products table exports.');
    await expect(nav).toContainText('Those records do not count as published findings or appear in Evidence downloads.');
    await expect(nav).toContainText('Do not add unlike register units');
    await expect(page.getByRole('region',{name:fixture.reader,exact:true})).toHaveCount(0);
    const search=page.getByRole('search').getByLabel('Search published evidence');
    await context.setOffline(true);
    await search.fill(fixture.q);await search.press('Enter');
    const source=listItems.filter({has:page.getByRole('heading',{name:fixture.label,exact:true})});
    await expect(source).toContainText(fixture.count);
    const opener=source.getByRole('link',{name:fixture.entry,exact:true});
    const target='#/products?'+new URLSearchParams({q:fixture.q,country:fixture.country});
    await expect(opener).toHaveAttribute('href',target);
    await opener.press('Enter');
    await expect(page).toHaveURL(target);
    await expect(search).toHaveValue(fixture.q);
    await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue(fixture.country);
    await expect(listItems).toHaveCount(1);
    const reader=page.getByRole('group',{name:'Selected supporting register',exact:true});
    await expect(reader).toBeFocused();
    const details=reader.getByRole('region',{name:fixture.reader,exact:true});
    for(const locator of fixture.locators)await expect(details).toContainText(locator);
    if(fixture.notThis)await expect(details).not.toContainText(fixture.notThis);
    const jump=nav.getByRole('button',{name:'Go to '+fixture.label+' source records'});
    await jump.press('Space');
    await expect(reader).toBeFocused();
    await expect(page).toHaveURL(target);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(fixture.width);
    await nav.screenshot({path:info.outputPath(`product-regulator-selected-${fixture.width}.png`)});
    await page.goBack();
    await expect(page).toHaveURL('#/products?'+new URLSearchParams({q:fixture.q}));
    await expect(search).toHaveValue(fixture.q);
    await expect(opener).toBeFocused();
    await expect(details).toHaveCount(0);
    await expect(listItems).toHaveCount(4);
    await page.goForward();
    await expect(page).toHaveURL(target);
    await expect(reader).toBeFocused();
    for(const locator of fixture.locators)await expect(details).toContainText(locator);
    if(fixture.notThis)await expect(details).not.toContainText(fixture.notThis);
    await search.fill('qqq-nonexistent');await search.press('Enter');
    await expect(nav).toContainText('0 of ');
    await expect(details).toContainText(/No .* match this search/);
    await page.evaluate(()=>{location.hash='#/products?country=FR'});
    await expect(nav).toHaveCount(0);
    expect(outbound).toEqual([]);
  });
}

test('product coverage navigation still serves the committed canonical distribution bytes',()=>{
  expect(readFileSync('dist/data/release.json')).toEqual(readFileSync('public/data/release.json'));
});

for(const width of [1200,320]){
  test(`source entry is one pointer target at ${width}px`,async({page})=>{
    // Narrow cards can wrap a source link across two lines.
    await page.setViewportSize({width,height:900});
    await page.goto('/#/products');
    const entry=page.getByRole('link',{name:'View Brazil supporting equipment evidence',exact:true});
    await expect(entry).toBeVisible();
    if(width===1200){
      // A deterministic larger-text fixture wraps regardless of hosted font metrics.
      await entry.evaluate(anchor=>{
        const card=anchor.parentElement!;
        Object.assign(card.style,{boxSizing:'content-box',inlineSize:'23ch',fontFamily:'monospace',fontSize:'20px',lineHeight:'2.4'});
        (anchor as HTMLAnchorElement).style.font='inherit';
      });
    }
    await entry.scrollIntoViewIfNeeded();
    const center=await entry.evaluate(anchor=>{
      const rect=anchor.getBoundingClientRect();
      const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
      const text=document.createRange();
      text.selectNodeContents(anchor);
      return {x,y,hit:anchor.contains(document.elementFromPoint(x,y)),height:rect.height,
        targets:anchor.getClientRects().length,lines:new Set(Array.from(text.getClientRects(),line=>line.top)).size};
    });
    if(width===1200)expect(center.lines).toBe(2);
    expect(center.targets).toBe(1);
    expect(center.hit).toBe(true);
    expect(center.height).toBeGreaterThanOrEqual(24);
    await page.mouse.click(center.x,center.y);
    await expect(page).toHaveURL('#/products?country=BR');
    await expect(page.getByRole('region',{name:'Reviewed Anvisa registration rows',exact:true}).getByRole('article')).toHaveCount(12);
    await page.goBack();
    await expect(entry).toBeFocused();
  });
}

for(const [country,id,title,cohort,count] of [
  ['BR','brazil','Brazil · ANVISA','supporting',12],
  ['IT','italy','Italy · Ministry of Health','supporting',10],
  ['TW','taiwan','Taiwan · FDA','supporting',6],
  ['CA','canada','Canada · MDALL','canonical',12],
] as const)test(`shared register summary reflects the existing separate Products and Evidence exports for ${country}`,async({page,context})=>{
  const outside:string[]=[];
  await context.route('**/*',route=>{
    if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
    outside.push(route.request().url());
    return route.abort();
  });
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/products?country='+country);
  const summary=page.getByRole('region',{name:'Equipment records by regulator',exact:true});
  const table=page.getByRole('region',{name:title+' register',exact:true});
  await expect(summary.getByRole('list',{name:'Reviewed source registers'}).locator(':scope > li')).toHaveCount(1);
  await expect(table.locator('[data-analytical-row]')).toHaveCount(count);
  await context.setOffline(true);
  const [productFile]=await Promise.all([page.waitForEvent('download'),table.getByRole('button',{name:'Export table JSON'}).press('Enter')]);
  const product=JSON.parse(readFileSync((await productFile.path())!,'utf8'));
  expect(product).toMatchObject({dataset:'product-'+id,cohort,row_count:count});
  const products=product.rows.map((row:{row_id:string})=>row.row_id).sort();
  expect(new Set(products).size).toBe(count);

  await page.evaluate(country=>{location.hash='#/evidence?country='+country;},country);
  const evidence=page.getByRole('region',{name:'Download evidence in view',exact:true});
  const download=evidence.getByRole('button',{name:'Download JSON'});
  if(cohort==='canonical'){
    await expect(evidence.getByRole('status')).toHaveText(count+' findings available to download.');
    const [file]=await Promise.all([page.waitForEvent('download'),download.press('Enter')]);
    const canonical=JSON.parse(readFileSync((await file.path())!,'utf8'));
    expect(canonical.row_count).toBe(count);
    expect(canonical.rows.map((row:{claim_id:string})=>row.claim_id).sort()).toEqual(products);
  }else{
    await expect(evidence.getByRole('status')).toHaveText('No findings match this view. No files are available to download.');
    await expect(download).toBeDisabled();
    await expect(evidence.getByRole('button',{name:'Download CSV'})).toBeDisabled();
  }
  await page.goBack();
  await expect(table.locator('[data-analytical-row]')).toHaveCount(count);
  expect(outside).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
