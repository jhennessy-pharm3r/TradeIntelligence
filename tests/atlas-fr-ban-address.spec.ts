import {expect,test} from '@playwright/test';
const origin='/#/organization?geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace';
const sirene='fr-sirene-30515140900136',fei='fda-facility-3001573851';

for(const width of [320,1440])test(`French source screens with multi-address atlas and native Back at ${width}`,async({page,context},info)=>{
  const requested:string[]=[],ext:string[]=[],errors:string[]=[];
  await context.route('**/*',r=>{const u=r.request().url();requested.push(u);if(new URL(u).hostname==='127.0.0.1')return r.continue();ext.push(u);return r.abort();});
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height:900});
  await page.goto(origin);
  const atlas=page.getByRole('region',{name:'Global evidence atlas'});
  const table=atlas.getByRole('table',{name:'Geography, role and source evidence'});
  await expect(table.locator('tbody tr')).toHaveCount(2);
  await expect(atlas.locator('path[data-atlas-address]')).toHaveCount(2);
  await expect(atlas).toContainText('2 mapped business addresses · France');
  await expect(atlas.getByText('Hauts-de-Seine, France · civic address points, not operating sites.',{exact:true})).toBeVisible();
  const baseline=[...requested];
  const assertClosePoints=async()=>{
    const markers=await atlas.locator('path[data-atlas-address]').evaluateAll(nodes=>nodes.map(node=>{
      const b=node.getBoundingClientRect();return {x:(b.left+b.right)/2,y:(b.top+b.bottom)/2};
    }));
    expect(markers).toHaveLength(2);
    expect(Math.hypot(markers[0].x-markers[1].x,markers[0].y-markers[1].y)).toBeGreaterThan(19);
  };
  await context.setOffline(true);
  await atlas.getByRole('button',{name:'Fit to cohort',exact:true}).press('Enter');
  await assertClosePoints();
  const as=table.getByRole('row').filter({hasText:'Allée Thérésa'});
  const asLink=as.getByRole('link',{name:'Read atlas evidence for '+sirene});
  const gen=table.getByRole('row').filter({hasText:'Avenue Louis Roche'});
  const feiLink=gen.getByRole('link',{name:'Read atlas evidence for '+fei});
  await as.getByRole('button',{name:'Locate mapped business address'}).press('Enter');
  await expect(atlas.getByRole('status').filter({hasText:'Selected:'})).toContainText('Allée Thérésa');
  await expect(atlas.getByRole('button',{name:'Lemgo area context'})).toHaveCount(0);
  await assertClosePoints();
  await atlas.screenshot({path:info.outputPath(`atlas-fr-ban-address-${width}.png`)});
  await asLink.press('Enter');
  await expect(page).toHaveURL(/#\/organization\?q=30515140900136&country=FR&at-atlas-sirene=30515140900136$/);
  await expect(page.getByRole('heading',{name:'SIRET 30515140900136',exact:true})).toBeFocused();
  await expect(page.getByRole('heading',{name:'SIRET 30515140900128',exact:true})).toHaveCount(0);
  await page.goBack();
  await expect(asLink).toBeFocused();
  await expect(atlas.getByRole('status').filter({hasText:'Selected:'})).toContainText('Allée Thérésa');
  await page.goForward();
  await expect(page.getByRole('heading',{name:'SIRET 30515140900136',exact:true})).toBeFocused();
  await page.goBack();
  await expect(asLink).toBeFocused();
  await feiLink.press('Enter');
  await expect(page).toHaveURL(/country=US&record=fda-facility-3001573851&geo=FR/);
  await expect(page.getByRole('heading',{name:'Diagnostica Stago - Gennevilliers',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'SIRET 30515140900136',exact:true})).toHaveCount(0);
  await page.goBack();
  await expect(feiLink).toBeFocused();
  await expect(table.locator('tbody tr')).toHaveCount(2);
  const field=atlas.getByLabel('Search atlas evidence');
  await field.fill('30515140900128');
  await field.press('Enter');
  await expect(table).toHaveCount(0);
  await page.goBack();
  await expect(table.locator('tbody tr')).toHaveCount(2);
  const countryButtons=atlas.getByRole('group',{name:'Atlas country selection'});
  await countryButtons.getByRole('button',{name:'All countries',exact:true}).press('Enter');
  await expect(table.locator('tbody tr')).toHaveCount(3);
  await countryButtons.getByRole('button',{name:'Germany',exact:true}).press('Enter');
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await expect(table).toContainText('Lehbrinksweg 59');
  await expect(atlas.getByText('Hauts-de-Seine, France · civic address points, not operating sites.',{exact:true})).toHaveCount(0);
  expect(ext).toEqual([]);expect(requested).toEqual(baseline);expect(errors).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

test('copy targets and active same-document France drills scrub outer and unrelated queries',async({page,context,browserName})=>{
  const publicOrigin=origin.replace('/#','/?outer=PRIVATE-OUTER#')+'&q=Diagnostica&at-atlas-search=Base&at-unrelated=PRIVATE-TABLE';
  const requests:string[]=[];
  const documents:{url:string;referer:string|undefined}[]=[];
  await context.route('**/*',async r=>{
    const req=r.request();
    requests.push(req.url());
    if(req.resourceType()==='document')documents.push({url:req.url(),referer:(await req.allHeaders()).referer});
    if(new URL(req.url()).hostname==='127.0.0.1')return r.continue();
    return r.abort();
  });
  await page.goto(publicOrigin);
  const atlas=page.getByRole('region',{name:'Global evidence atlas'});
  const sireneLink=atlas.getByRole('link',{name:'Read atlas evidence for '+sirene});
  const fdaLink=atlas.getByRole('link',{name:'Read atlas evidence for '+fei});
  const srHash='#/organization?q=30515140900136&country=FR&at-atlas-sirene=30515140900136';
  const feiHash='#/organization?country=US&record='+fei+'&geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace';
  for(const [link,hash] of [[sireneLink,srHash],[fdaLink,feiHash]] as const){
    const url=new URL(locationFor(page,hash)).href;
    await expect(link).toHaveAttribute('href',url);
    await expect(link).toHaveAttribute('rel','noreferrer');
    expect(await link.evaluate(e=>(e as HTMLAnchorElement).href)).toBe(url);
    expect(url).not.toMatch(/PRIVATE|Diagnostica|at-atlas-search|at-unrelated/);
  }
  const beforeRequests=[...requests];
  for(const [link,hash,heading] of [
    [sireneLink,srHash,'SIRET 30515140900136'],[fdaLink,feiHash,'Diagnostica Stago - Gennevilliers'],
  ] as const){
    await link.press('Enter');
    await expect(page).toHaveURL(locationFor(page,hash));
    await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(new URL(publicOrigin,page.url()).href);
    await expect(link).toBeFocused();
    await page.goForward();
    await expect(page).toHaveURL(locationFor(page,hash));
    await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();
    await page.goBack();
    await expect(link).toBeFocused();
  }
  expect(requests).toEqual(beforeRequests);
  if(browserName==='chromium'){
    const [newTab]=await Promise.all([context.waitForEvent('page'),sireneLink.click({modifiers:['Control']})]);
    await newTab.waitForURL(locationFor(page,srHash));
    await expect(newTab.getByRole('heading',{name:'SIRET 30515140900136',exact:true})).toBeVisible();
    expect(documents).toHaveLength(2);
    expect(documents[1].referer).toBeUndefined();
    expect(documents[1].url).not.toMatch(/PRIVATE/);
    await newTab.close();
  }
});
function locationFor(page:{url():string},hash:string){
  const url=new URL(page.url());url.search='';url.hash=hash;return url.href;
}
