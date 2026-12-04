import {expect,test} from '@playwright/test';

const start='/#/products?q=K130090&country=US&record=fda-decision-jpa-k130090';
const browse='Read 3 FDA filed-name occurrences';
const three=[
  {id:'4706602',listing:'882060',record:'3001573851'},
  {id:'3033574',listing:'722097',record:'2245451'},
  {id:'3033575',listing:'722097',record:'2245451'},
];

for(const width of [320,1440])test(`reviewed decision opens exact archived name and restores the same link at ${width}px`,async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',request=>{
    const url=new URL(request.request().url());
    if(url.hostname==='127.0.0.1')return request.continue();
    outbound.push(url.href);return request.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto(start);
  const reader=page.getByRole('region',{name:'FDA decision facts in app'});
  const opener=reader.getByText(browse,{exact:true});
  const list=reader.getByRole('list',{name:'FDA filed-name occurrences'});
  await expect(opener).toBeVisible();
  await expect(list).toBeHidden();
  await context.setOffline(true);
  await opener.press('Enter');
  await expect(reader).toContainText('Packaging is not a filing or decision date.');
  await expect(reader).toContainText('do not establish product identity, current approval, ownership, production or trade');
  await expect(list.getByRole('link')).toHaveCount(3);
  for(const row of three){
    const link=list.getByRole('link',{name:new RegExp('listing '+row.listing+' · name record '+row.id+'$')});
    const target='#/organization?country=US&record=fda-facility-'+row.record+'&at-fda-filing-name='+row.id;
    await expect(link).toHaveAttribute('href',target);
    await link.press('Enter');
    await expect(page).toHaveURL(url=>url.hash===target);
    const selected=page.locator('[data-selected-fda-name="'+row.id+'"]');
    await expect(selected).toBeFocused();
    await expect(selected.getByRole('link',{name:'Filed application reference',exact:true})).toBeVisible();
    await expect(selected.getByRole('link',{name:'View this filed name in the FDA listing directory',exact:true})).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(start);
    await expect(link).toBeFocused();
  }
  await page.goForward();
  await expect(page.locator('[data-selected-fda-name="3033575"]')).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outbound).toEqual([]);
});

test('no return links on out-of-cohort FDA decisions or other page/jurisdiction scopes',async({page})=>{
  const branch=page.getByText(/^Read \d+ FDA filed-name occurrence/);
  for(const path of [
    '/#/products?country=FR&record=fda-decision-jpa-k130090',
    '/#/evidence?country=US&record=fda-decision-jpa-k130090',
    '/#/products?country=US&record=fda-decision-jpa-k253658',
    '/#/products?country=US',
  ]){
    await page.goto(path);
    await expect(page.getByRole('search').getByLabel('Search published evidence')).toBeVisible();
    if(path.includes('/#/evidence')||path.includes('k253658'))
      await expect(page.getByRole('region',{name:'FDA decision facts in app'})).toBeVisible();
    await expect(branch).toHaveCount(0);
  }
});

test('actual copied/new-tab filing link strips outer query and sends no Referer',async({page,context})=>{
  await page.goto('/?private=local-only'+start.slice(1));
  await page.getByText(browse,{exact:true}).press('Enter');
  const link=page.getByRole('list',{name:'FDA filed-name occurrences'}).getByRole('link',{name:/4706602$/});
  await expect(link).toHaveAttribute('rel','noreferrer');
  const absolute=await link.evaluate(a=>(a as HTMLAnchorElement).href);
  const url=new URL(absolute);
  expect(url.search).toBe('');
  expect(url.hash).toBe('#/organization?country=US&record=fda-facility-3001573851&at-fda-filing-name=4706602');
  const incoming=context.waitForEvent('request',r=>r.isNavigationRequest()&&r.url()===new URL('/',absolute).href);
  const popup=context.waitForEvent('page');
  await link.click({modifiers:['Control']});
  const opened=await popup;
  await expect(opened).toHaveURL(absolute);
  expect((await (await incoming).allHeaders()).referer).toBeUndefined();
  await expect(page).toHaveURL(source=>source.searchParams.get('private')==='local-only');
});
