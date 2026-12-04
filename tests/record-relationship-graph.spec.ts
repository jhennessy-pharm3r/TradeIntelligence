import {test,expect} from '@playwright/test';
for(const width of [320,1440])test(`record graph follows only exact scoped relationships at ${width}px`,async({page,context,baseURL})=>{
 const origin=new URL(baseURL!).origin;const outside:string[]=[];const errors:Error[]=[];
 page.on('pageerror',e=>errors.push(e));
 await context.route('**/*',r=>{const host=new URL(r.request().url()).origin;if(host===origin)return r.continue();outside.push(host);return r.abort();});
 await page.setViewportSize({width,height:900});
 await page.goto('/#/overview?q=K212183&country=US');
 const network=page.getByRole('region',{name:'Explore the Stago evidence network'});
 const detail=network.locator('.pn-detail');
 const visual=network.getByRole('region',{name:'Visual relationships'});
 await expect(detail).toContainText('K212183');
 await visual.getByRole('button',{name:'Show relationship graph',exact:true}).click();
 const diagram=visual.getByRole('region',{name:'Record relationship diagram; scroll to pan'});
 await expect(diagram).toBeVisible();
 await expect(diagram.locator('.rrg-center')).toContainText('K212183');
 await visual.getByRole('combobox',{name:'Relationship type'}).selectOption('listing-application-primary-code');
 const listing=diagram.locator('button[data-related-node="listing:registration-index-0251"]');
 await expect(listing).toBeVisible();
 await expect(diagram.locator('path[data-edge-kind="listing-application-primary-code"]')).toHaveCount(await diagram.locator('.rrg-neighbor').count());
 const before=await diagram.evaluate(el=>el.scrollWidth);
 await visual.getByRole('button',{name:'Zoom in relationship graph'}).click();
 await expect(visual).toContainText('125%');
 expect(await diagram.evaluate(el=>el.scrollWidth)).toBeGreaterThan(before);
 await visual.getByRole('button',{name:'Reset view'}).click();
 await expect(visual).toContainText('100%');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await context.setOffline(true);
 await listing.press('Enter');
 await expect(detail.getByRole('heading',{level:4})).toBeFocused();
 await expect(diagram.locator('.rrg-center')).toContainText('registration-index-0251');
 const reverse=diagram.locator('button[data-related-node="application:K212183"]');
 await expect(reverse).toBeVisible();
 await reverse.press('Space');
 await expect(detail.getByRole('heading',{level:4})).toBeFocused();
 await expect(diagram.locator('.rrg-center')).toContainText('K212183');
 const source=detail.getByRole('link',{name:'Open matching Product 360 dossiers for K212183',exact:true});
 await source.press('Enter');
 await expect(page.getByRole('region',{name:'Product 360 source dossier'})).toBeVisible();
 await page.goBack();await expect(source).toBeFocused();
 const reader=detail.getByRole('link',{name:/Open source reader for .*K212183$/});
 await expect(reader).toHaveAttribute('href',origin+'/#/products?record=fda-decision-jpa-k212183');
 await reader.press('Enter');
 await expect(page).toHaveURL('/#/products?record=fda-decision-jpa-k212183');
 await page.goBack();
 await expect(page).toHaveURL('/#/overview?q=K212183&country=US');
 await expect(reader).toBeFocused();
 await expect(detail.getByRole('heading',{level:4})).toHaveText('STA R Max 3, STA Compact Max 3');

 await context.setOffline(false);
 for(const scope of ['country=CA','country=US&country=CA']){
  await page.goto('/#/overview?q=K212183&'+scope);
  await expect(network.getByText(scope==='country=CA'
    ?'No admitted records match the selected scope. Change the filters to explore other evidence.'
    :/can’t use these filters/)).toBeVisible();
  await expect(network.getByRole('region',{name:'Visual relationships'})).toHaveCount(0);
 }
 expect(outside).toEqual([]);expect(errors).toEqual([]);
});


for(const width of [320,1440])test(`record graph pages all ten exact DSRV links without changing the complete list at ${width}px`,async({page,context,baseURL})=>{
 const origin=new URL(baseURL!).origin,outside:string[]=[],errors:string[]=[];
 await context.route('**/*',r=>{
  const host=new URL(r.request().url()).origin;
  if(host===origin)return r.continue();
  outside.push(host);return r.abort();
 });
 page.on('pageerror',e=>errors.push(e.name));
 await page.setViewportSize({width,height:900});
 await page.goto('/#/overview?q=3004737529&country=US');
 const network=page.getByRole('region',{name:'Explore the Stago evidence network'});
 await network.getByRole('button',{name:/FDA establishments/}).press('Enter');
 const detail=network.locator('.pn-detail');
 await expect(detail.getByRole('heading',{level:4})).toContainText('DSRV, INC.');
 const complete=detail.locator('ul.pn-connections > li > button');
 await expect(complete).toHaveCount(10);
 const completeBefore=await complete.allTextContents();
 const expected=completeBefore.map(text=>text.split(' · ').at(-1)!);
 expect(expected).toContain('registration-index-0332');
 expect(new Set(expected).size).toBe(10);

 await context.setOffline(true);
 const visual=detail.getByRole('region',{name:'Visual relationships'});
 await visual.getByRole('button',{name:'Show relationship graph',exact:true}).press('Enter');
 const diagram=visual.getByRole('region',{name:'Record relationship diagram; scroll to pan'});
 const buttons=diagram.locator('button[data-related-node]');
 const ids=()=>buttons.evaluateAll(els=>els.map(el=>el.getAttribute('data-related-node')!));
 const previous=visual.getByRole('button',{name:'Previous relationship links'});
 const next=visual.getByRole('button',{name:'Next relationship links'});
 await expect(visual.getByText('Showing 1–6 of 10 direct links',{exact:true})).toBeVisible();
 await expect(buttons).toHaveCount(6);
 await expect(previous).toBeDisabled();
 const first=await ids();
 await next.press('Enter');
 await expect(visual.getByText('Showing 7–10 of 10 direct links',{exact:true})).toBeVisible();
 await expect(buttons).toHaveCount(4);
 await expect(next).toBeDisabled();
 const second=await ids();
 const endpoints=[...first,...second];
 expect(new Set(endpoints).size).toBe(10);
 expect(endpoints.every(id=>id.startsWith('listing:'))).toBe(true);
 expect(endpoints.map(id=>id.slice('listing:'.length)).sort()).toEqual([...expected].sort());
 expect(await complete.allTextContents()).toEqual(completeBefore);
 await previous.press('Space');
 await expect(visual.getByText('Showing 1–6 of 10 direct links',{exact:true})).toBeVisible();
 expect(await ids()).toEqual(first);
 await expect(complete).toHaveCount(10);

 const listingId='listing:registration-index-0332';
 if(!first.includes(listingId))await next.press('Enter');
 const listing=diagram.locator('button[data-related-node="'+listingId+'"]');
 await listing.press('Enter');
 await expect(detail.getByRole('heading',{level:4})).toBeFocused();
 const reader=detail.locator(':scope > .pn-actions').getByRole('link',{name:/Open source reader for .*registration-index-0332$/});
 const directory='/#/products?country=US&at-stago-registration-directory-search=registration-index-0332';
 await expect(reader).toHaveAttribute('href',origin+directory);
 await reader.press('Enter');
 await expect(page).toHaveURL(directory);
 const rows=page.getByRole('region',{name:'FDA registration and listing directory',exact:true}).locator('[data-analytical-row]');
 await expect(rows).toHaveCount(1);
 await expect(rows).toHaveAttribute('data-analytical-row','registration-index-0332');
 await page.goBack();
 await expect(page).toHaveURL('/#/overview?q=3004737529&country=US');
 await expect(reader).toBeFocused();
 await expect(detail.locator('dl.pn-fields')).toContainText('registration-index-0332');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(outside).toEqual([]);expect(errors).toEqual([]);
});
