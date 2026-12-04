import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import data from '../src/stago-listing-directory.runtime.json' with {type:'json'};
for(const width of [320,1440])test('reviewed upstream registration directory filters, exports and opens exact facility '+width,async({page,context})=>{await page.setViewportSize({width,height:900});await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());await page.goto('/#/products?country=US');const panel=page.getByRole('region',{name:'FDA registration and listing directory'}),table=panel.getByRole('region',{name:'Reviewed upstream registration combinations'});await expect(panel).toContainText('288 listing rows');await expect(panel).toContainText('386 distinct reported combinations');await expect(table).toContainText('386 of 386 rows match');const fei='3003943960',n=data.rows.filter(r=>r.fei===fei).length;await table.getByLabel('Reported establishment FEI').selectOption(JSON.stringify(fei));await expect(table).toContainText(n+' of 386 rows match');await expect(table.locator('[data-analytical-row]')).toHaveCount(n);const event=page.waitForEvent('download');await table.getByRole('button',{name:'Export table JSON'}).click();const output=JSON.parse(readFileSync((await(await event).path())!,'utf8'));expect(output.row_count).toBe(n);expect(output.filters.scope.evidenceTier).toBe('reviewed-upstream');expect(output.rows.every((r:{values:{fei:string};detail_route:string})=>r.values.fei===fei&&r.detail_route==='#/organization?country=US&record=fda-facility-'+fei)).toBe(true);const opener=table.getByRole('link',{name:/Open exact FDA filing evidence for 3003943960/}).first();await opener.press('Enter');await expect(page).toHaveURL(/record=fda-facility-3003943960/);await page.goBack();await expect(opener).toBeVisible();await expect(opener).toBeFocused();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);await page.goto('/#/products?country=FR');await expect(panel).toHaveCount(0);});

for(const width of [320,1440])test('original-listing parity appears only as fixed-cohort provenance '+width,async({page,context},info)=>{
 const audit=JSON.parse(readFileSync(new URL('../lanes/d-fda-listing-parity/receipt.json',import.meta.url),'utf8'));
 await page.setViewportSize({width,height:900});
 let outbound=0;
 await context.route('**/*',r=>{if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();outbound++;return r.abort();});
 await page.goto('/#/products?country=US&q=3003943960');
 const panel=page.getByRole('region',{name:'FDA registration and listing directory'});
 await expect(panel).toContainText('386 distinct reported combinations');
 const table=panel.getByRole('region',{name:'Reviewed upstream registration combinations'});
 const count=data.rows.filter(r=>r.fei==='3003943960').length;
 await expect(table).toContainText(count+' of '+count+' rows match');
 const summary=panel.getByText('Source vintage and reconciliation',{exact:true});
 const evidence=panel.getByText('Original FDA archive cross-check:',{exact:true});
 await expect(evidence).not.toBeVisible();
 await summary.press('Enter');
 await expect(evidence).toBeVisible();
 await expect(panel).toContainText(audit.exactTupleMatches+' of '+audit.counts.upstreamDistinctTuples+' exact combination keys');
 const coverage=panel.getByRole('list',{name:'Full-directory coverage at this source vintage',exact:true});
 await expect(coverage.getByRole('listitem')).toHaveCount(3);
 await expect(coverage.getByRole('listitem').nth(0)).toHaveText('34 combinations have a verified archived FDA filing link in the directory.');
 await expect(coverage.getByRole('listitem').nth(1)).toHaveText('350 more reproduce the filed text exactly but are outside that filing proof.');
 await expect(coverage.getByRole('listitem').nth(2)).toHaveText('2 directory labels differ from the original FDA text and remain unconfirmed.');
 await expect(panel).toContainText('The original archives also contain 2 separately held keys. These are not confirmed matches to the held directory labels and are not additional directory rows.');
 await expect(panel).toContainText('Coverage partition receipt SHA-256: b6615354d1d9b696bcd7682ac737b39799fd206164a403d8825b56577ab4153c');
 await expect(panel).toContainText('All 8 repeats came from 4 of the exact-text-only combinations.');
 await expect(panel).toContainText('originals contained '+audit.counts.rawExpandedOccurrences+' expanded observations');
 await expect(panel).toContainText('gives '+audit.counts.distinctListingTupleOccurrences);
 await expect(panel).toContainText('not the filtered directory rows');
 await expect(panel.getByRole('link',{name:'Original FDA archive audit receipt (new tab)'})).toHaveAttribute('href',/\/blob\/14191df63dfd57b767737b8765c679719894fbe5\/lanes\/d-fda-listing-parity\/receipt.json$/);
 await expect(table).toContainText(count+' of '+count+' rows match');
 const original=page.url();
 const search=table.getByLabel('Search this table',{exact:true});
 await search.fill('not an exact FDA directory witness');await search.press('Enter');
 await expect(table).toContainText('0 of '+count+' rows match');
 await expect(coverage).toBeVisible();
 await expect(coverage).toContainText('350 more reproduce');
 await page.goBack();
 await expect(page).toHaveURL(original);
 await expect(table).toContainText(count+' of '+count+' rows match');
 await expect(coverage).toBeVisible();
 await summary.locator('..').screenshot({path:info.outputPath('listing-coverage-provenance-'+width+'.png')});
 const opener=table.getByRole('link',{name:/Open exact FDA filing evidence for 3003943960/}).first();
 await opener.press('Enter');
 await expect(page).toHaveURL(/record=fda-facility-3003943960&at-fda-filing-name=/);
 await page.goBack();
 await expect(page).toHaveURL(original);
 await expect(opener).toBeFocused();
 expect(outbound).toBe(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

const selectedScopes=[
 {width:320,tuple:'registration-index-0256',fei:'2245451',listing:'722075',name:'3033506',nearby:'3033505'},
 {width:1440,tuple:'registration-index-0010',fei:'3001573851',listing:'882060',name:'4706602',nearby:null},
] as const;
for(const fixture of selectedScopes)test('exact ordinary filing selection remains a bounded archive drill-through '+fixture.width,async({page,context},info)=>{
 const {width,tuple,fei,listing,name,nearby}=fixture;
 const outbound:string[]=[],errors:string[]=[];
 page.on('pageerror',err=>errors.push(err.message));
 await context.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.hostname==='127.0.0.1')return r.continue();
  outbound.push(u.href);return r.abort();
 });
 await page.setViewportSize({width,height:900});
 await page.goto('/#/products?country=US&q='+fei);
 const panel=page.getByRole('region',{name:'FDA registration and listing directory'});
 const table=panel.getByRole('region',{name:'Reviewed upstream registration combinations'});
 const query=table.getByLabel('Search this table',{exact:true});
 await query.fill(tuple);await query.press('Enter');
 await expect(table.locator('[data-analytical-row]')).toHaveCount(1);
 const opener=table.getByRole('link',{name:new RegExp('Open exact FDA filing evidence for '+fei)});
 const origin=page.url();
 const href='#/organization?country=US&record=fda-facility-'+fei+'&at-fda-filing-name='+name;
 await expect(opener).toHaveAttribute('href',href+'&at-stago-registration-directory-search='+tuple);

 for(const format of ['JSON','CSV']){
  const [file]=await Promise.all([page.waitForEvent('download'),table.getByRole('button',{name:'Export table '+format,exact:true}).click()]);
  const path=await file.path();
  if(!path)throw Error('Missing directory export');
  const raw=readFileSync(path,'utf8');
  expect(raw).not.toContain('at-fda-filing-name');
  expect(raw).toContain('#/organization?country=US&record=fda-facility-'+fei);
 }

 await context.setOffline(true);
 await opener.press('Enter');
 await expect(page).toHaveURL(origin.split('#')[0]+href+'&at-stago-registration-directory-search='+tuple);
 const facility=page.getByRole('region',{name:'FDA facility address records'});
 const filing=facility.getByRole('region',{name:'FDA device listings: selected equipment'});
 const target=filing.locator('[data-selected-fda-name]');
 await expect(target).toHaveAttribute('data-selected-fda-name',name);
 await expect(target).toBeFocused();
 await expect(target).toContainText('not an independently identified commercial product');
 const detail=target.locator('xpath=ancestor::details[1]');
 await expect(detail.locator('summary').first()).toContainText('FDA listing '+listing+':');
 await expect(filing.locator('details[open]')).toHaveCount(2);
 if(nearby)await expect(detail.getByText(new RegExp('name ID '+nearby+'$'))).toBeVisible();
 const layout=await target.evaluate(row=>{
  const names=row.closest('ul')!,listings=names.parentElement!.closest('ul')!;
  const selected=getComputedStyle(row);
  const range=document.createRange();
  range.selectNodeContents(row.querySelector('p')!);
  return {
   width:row.getBoundingClientRect().width, lines:range.getClientRects().length,
   rem:parseFloat(getComputedStyle(document.documentElement).fontSize),
   indents:[listings,names].map(list=>parseFloat(getComputedStyle(list).paddingInlineStart)),
   markers:[listings,names].map(list=>getComputedStyle(list).listStyleType),
   outline:selected.outlineStyle,
  };
 });
 await info.attach('filing-name-layout-'+width,{body:JSON.stringify(layout),contentType:'application/json'});
 expect(layout.indents).toEqual(width===320?[layout.rem,layout.rem]:[40,40]);
 expect(layout.markers).not.toContain('none');
 expect(layout.outline).not.toBe('none');
 if(width===320)expect(layout.width).toBeGreaterThanOrEqual(180);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await detail.screenshot({path:info.outputPath('ordinary-filing-drill-'+width+'.png')});
 await page.goBack();
 await expect(page).toHaveURL(origin);
 await expect(query).toHaveValue(tuple);
 await expect(opener).toBeFocused();
 await page.goForward();
 await expect(target).toBeFocused();

 // Copying the public locator is supported; duplicate, forged and cross-FEI
 // inputs leave the ordinary facility reader intact but select no filing row.
 for(const bad of [href+'&at-fda-filing-name='+name,href.replace(name,'9999999999'),
   href.replace('record=fda-facility-'+fei,'record=fda-facility-3003943960')]){
  await page.evaluate(hash=>{location.hash=hash;},bad);
  await expect(page).toHaveURL(origin.split('#')[0]+bad);
  await expect(facility.getByRole('link',{name:'Close facility detail'})).toBeVisible();
  await expect(target).toHaveCount(0);
  await expect(filing.locator('details[open]')).toHaveCount(0);
 }
 await page.evaluate(hash=>{location.hash=hash;},href);
 await expect(target).toHaveAttribute('data-selected-fda-name',name);
 await expect(target).toBeFocused();
 expect(outbound).toEqual([]);
 expect(errors).toEqual([]);
});

test('directory rows outside the bridge continue to open the plain facility reader',async({page})=>{
 const tuple='registration-index-0001';
 const row=data.rows.find(x=>x.id===tuple)!;
 await page.goto('/#/products?country=US&at-stago-registration-directory-search='+tuple);
 const table=page.getByRole('region',{name:'Reviewed upstream registration combinations'});
 const opener=table.getByRole('link',{name:new RegExp('Open FDA facility evidence for '+row.fei)});
 await expect(opener).toHaveAttribute('href','#/organization?country=US&record='+row.facilityRecord+'&at-stago-registration-directory-search='+tuple);
 await opener.press('Enter');
 const facility=page.getByRole('region',{name:'FDA facility address records'});
 await expect(facility.getByRole('link',{name:'Close facility detail'})).toBeVisible();
 await expect(facility.locator('[data-selected-fda-name]')).toHaveCount(0);
 await page.goBack();
 await expect(opener).toBeFocused();
});

for(const width of [320,1440])test('same filing can focus another exact archived name after manual disclosure close '+width,async({page,context})=>{
 const outbound:string[]=[];
 await context.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.hostname==='127.0.0.1')return r.continue();
  outbound.push(u.href);return r.abort();
 });
 await page.setViewportSize({width,height:900});
 const href=(name:string)=>'#/organization?country=US&record=fda-facility-2245451&at-fda-filing-name='+name;
 const go=async(hash:string)=>{
  await page.evaluate(next=>{location.hash=next;},hash);
  await expect(page).toHaveURL(url=>url.hash===hash);
 };
 const first='3033506', second='3033505'; // Both exact name rows in listing 722075.
 await page.goto('/'+href(first));
 const filing=page.getByRole('region',{name:'FDA device listings: selected equipment'});
 const target=filing.locator('[data-selected-fda-name]');
 const outerTitle=filing.getByText('Read 12 FDA equipment listing records',{exact:true});
 const outer=outerTitle.locator('..');
 const innerTitle=filing.getByText(/^FDA listing 722075:/);
 const inner=innerTitle.locator('..');
 const otherTitle=filing.getByText(/^FDA listing 721892:/), other=otherTitle.locator('..');
 await expect(target).toHaveAttribute('data-selected-fda-name',first);
 await expect(target).toBeFocused();
 await context.setOffline(true);

 await innerTitle.press('Space');
 await expect(inner).toHaveJSProperty('open',false);
 await expect(target).not.toBeVisible();
 await go(href(first)+'&at-stago-registration-directory-page=2');
 await expect(inner).toHaveJSProperty('open',false);
 await expect(innerTitle).toBeFocused();

 await go(href(second));
 await expect(target).toHaveAttribute('data-selected-fda-name',second);
 await expect(inner).toHaveJSProperty('open',true);
 await expect(target).toBeVisible();
 await expect(target).toBeFocused();
 await expect(other).toHaveJSProperty('open',false);

 await otherTitle.press('Space');
 await expect(other).toHaveJSProperty('open',true);
 await outerTitle.press('Space');
 await expect(outer).toHaveJSProperty('open',false);
 await expect(target).not.toBeVisible();
 await go(href(first));
 await expect(target).toHaveAttribute('data-selected-fda-name',first);
 await expect(outer).toHaveJSProperty('open',true);
 await expect(inner).toHaveJSProperty('open',true);
 await expect(target).toBeVisible();
 await expect(target).toBeFocused();
 await expect(other).toHaveJSProperty('open',true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(outbound).toEqual([]);
});

for(const width of [320,1440])test('direct FDA filing evidence links back to only the exact directory row '+width,async({page,context})=>{
 const fei='3003943960',listing='254064',name='400912',tuple='registration-index-0340';
 const facility='#/organization?country=US&record=fda-facility-'+fei;
 const direct=facility+'&at-fda-filing-name='+name;
 const directory='#/products?country=US&at-stago-registration-directory-search='+tuple;
 const outbound:string[]=[];
 await context.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.hostname==='127.0.0.1')return r.continue();
  outbound.push(u.href);return r.abort();
 });
 await page.setViewportSize({width,height:900});
 await page.goto('/'+direct+'&at-stago-registration-directory-search=arbitrary&at-stago-registration-directory-page=2');
 const filing=page.getByRole('region',{name:'FDA device listings: selected equipment'});
 const target=filing.locator('[data-selected-fda-name="'+name+'"]');
 const reverse=filing.getByRole('link',{name:'View this filed name in the FDA listing directory',exact:true});
 await expect(target).toBeFocused();
 await expect(target).toContainText('not an independently identified commercial product');
 await expect(reverse).toHaveCount(1);
 await expect(reverse).toHaveAttribute('href',directory);
 await expect(target.getByRole('link',{name:'View this filed name in the FDA listing directory',exact:true})).toBeVisible();
 await filing.getByText('Show four FDA archive fingerprints and links',{exact:true}).press('Enter');
 await expect(filing.getByRole('link',{name:/^FDA .* ZIP \(new tab\)$/})).toHaveCount(4);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

 await context.setOffline(true);
 if(width===320)await reverse.press('Enter');else await reverse.click();
 await expect(page).toHaveURL('/'+directory);
 const table=page.getByRole('region',{name:'Reviewed upstream registration combinations'});
 await expect(table.locator('[data-analytical-row]')).toHaveCount(1);
 const opener=table.getByRole('link',{name:new RegExp('^Open exact FDA filing evidence for '+fei)});
 await expect(opener).toHaveAttribute('href',direct+'&at-stago-registration-directory-search='+tuple);
 await expect(opener).toBeFocused();
 await expect(opener).toBeInViewport({ratio:.5});
 await opener.press('Enter');
 await expect(target).toBeFocused();
 await expect(target.locator('xpath=ancestor::details[1]').locator('summary').first()).toContainText('FDA listing '+listing+':');
 await page.goBack();
 await expect(page).toHaveURL('/'+directory);
 await expect(opener).toBeFocused();
 await page.goBack();
 await expect(page).toHaveURL('/'+direct+'&at-stago-registration-directory-search=arbitrary&at-stago-registration-directory-page=2');
 await expect(target).toBeVisible();
 await expect(reverse).toHaveAttribute('href',directory);

 for(const bad of [facility,facility+'&at-fda-filing-name=4706588',facility+'&at-fda-filing-name=9999999999',
   direct+'&at-fda-filing-name='+name,direct.replace(fei,'3001573851')]){
  await page.goto('/'+bad);
  await expect(filing).toBeVisible();
  await expect(reverse).toHaveCount(0);
  await expect(filing.locator('[data-selected-fda-name]')).toHaveCount(0);
 }
 expect(outbound).toEqual([]);
});


for(const width of [320,1440])test('copied and edited directory filters never request reverse-link focus '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const tuple='registration-index-0340',field='at-stago-registration-directory-search',fei='3003943960';
 const directory='/#/products?country=US&'+field+'='+tuple;
 const direct='/#/organization?country=US&record=fda-facility-'+fei+'&at-fda-filing-name=400912';
 const table=page.getByRole('region',{name:'Reviewed upstream registration combinations'});
 const opener=table.getByRole('link',{name:new RegExp('^Open exact FDA filing evidence for '+fei)});
 const search=table.getByLabel('Search this table',{exact:true});
 await page.goto(directory);
 await expect(table.locator('[data-analytical-row]')).toHaveCount(1);
 await expect(opener).not.toBeFocused();
 await page.goto('/#/overview');
 await page.goBack();
 await expect(page).toHaveURL(directory);
 await expect(table.locator('[data-analytical-row]')).toHaveCount(1);
 await expect(opener).not.toBeFocused();

 await page.goto('/#/products?country=US');
 await search.fill(tuple);
 await search.press('Enter');
 await expect(page).toHaveURL(directory);
 await expect(search).toBeFocused();
 await expect(table.locator('[data-analytical-row]')).toHaveCount(1);
 await expect(opener).not.toBeFocused();

 for(const unsafe of [directory+'&'+field+'='+tuple,directory+'&country=US',
   directory+'&q='+tuple,directory.replace(tuple,'registration-index-9999')]){
  await page.goto(unsafe);
  await expect(page).toHaveURL(unsafe);
  expect(await page.evaluate(()=>document.activeElement?.getAttribute('data-finding-opener'))).not.toBe('listing-directory:'+tuple);
 }

 await page.goto(direct);
 const reverse=page.getByRole('link',{name:'View this filed name in the FDA listing directory',exact:true});
 await expect(reverse).toBeVisible();
 // A direct URL or script activation of the native href may navigate, but
 // it cannot opt in to the deliberate control's one-shot focus handoff.
 await reverse.evaluate((link:HTMLAnchorElement)=>link.click());
 await expect(page).toHaveURL(directory);
 await expect(table.locator('[data-analytical-row]')).toHaveCount(1);
 await expect(opener).not.toBeFocused();
});
