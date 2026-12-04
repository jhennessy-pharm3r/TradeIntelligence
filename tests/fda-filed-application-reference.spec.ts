import {expect,test} from '@playwright/test';

const start='/#/organization?country=US&record=fda-facility-3001573851&at-fda-filing-name=4706602';
const target='#/products?country=US&record=fda-decision-jpa-k130090';

for(const width of [320,1440])test(`exact filed reference reaches the dated FDA decision and returns to the same name at ${width}px`,async({page,context})=>{
  const blocked:string[]=[];
  await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():
    (blocked.push(route.request().url()),route.abort()));
  await page.setViewportSize({width,height:900});
  await page.goto(start);
  const selected=page.locator('[data-selected-fda-name="4706602"]');
  const link=selected.getByRole('link',{name:'Filed application reference',exact:true});
  await expect(selected).toBeFocused();
  await expect(link).toHaveAttribute('href',target);
  await expect(selected).toContainText('K130090 (JPA)');
  await expect(selected.locator('time[datetime="2026-11-30"]')).toBeVisible();
  await expect(selected.locator('time[datetime="2013-02-12"]')).toBeVisible();
  await expect(selected).toContainText('does not establish the same product, current approval, ownership, operations or trade');
  await link.focus();
  await link.press('Enter');
  await expect(page).toHaveURL(url=>url.hash===target);
  await expect(page.getByText(/FDA records Substantially Equivalent.+K130090/).last()).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(url=>url.hash===start.slice(1));
  await expect(link).toBeFocused();
  await expect(selected.getByRole('link',{name:'View this filed name in the FDA listing directory'})).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(url=>url.hash===target);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(blocked).toEqual([]);
});

test('blank, unavailable, and unselected name rows do not gain a decision link',async({page})=>{
  const decision=page.getByRole('link',{name:'Filed application reference',exact:true});
  for(const [fei,name] of [['3001573851','4706591'],['2245451','5757903']]){
    await page.goto(`/#/organization?country=US&record=fda-facility-${fei}&at-fda-filing-name=${name}`);
    const selected=page.locator(`[data-selected-fda-name="${name}"]`);
    await expect(selected.getByRole('link',{name:'View this filed name in the FDA listing directory'})).toBeVisible();
    await expect(decision).toHaveCount(0);
  }
  await page.goto('/#/organization?country=US&record=fda-facility-3001573851');
  await expect(page.getByRole('region',{name:'FDA device listings: selected equipment'})).toBeVisible();
  await expect(decision).toHaveCount(0);
});

test('copied or new-tab reference and actual request omit outer query and referrer',async({page,context})=>{
  const sentinel='local-only-not-for-share';
  await page.goto('/?private='+sentinel+start.slice(1));
  const link=page.getByRole('link',{name:'Filed application reference',exact:true});
  await expect(link).toHaveAttribute('rel','noreferrer');
  const absolute=await link.evaluate(a=>(a as HTMLAnchorElement).href);
  expect(new URL(absolute).search).toBe('');
  expect(new URL(absolute).hash).toBe(target);
  const requestResult=context.waitForEvent('request',r=>r.isNavigationRequest()&&r.url()===new URL('/',absolute).href);
  const newTab=context.waitForEvent('page');
  await link.click({modifiers:['Control']});
  const opened=await newTab;
  const request=await requestResult;
  await expect(opened).toHaveURL(absolute);
  expect((await request.allHeaders()).referer).toBeUndefined();
  await expect(page).toHaveURL(url=>url.searchParams.get('private')===sentinel);
});
