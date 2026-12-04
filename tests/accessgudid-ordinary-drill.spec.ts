import {expect,test} from '@playwright/test';

const exact = [
  {di:'03607450590265', model:'59026', published:'2018-10-30', version:'2023-08-02'},
  {di:'03607450590135', model:'59013', published:'2016-09-15', version:'2022-09-16'},
] as const;

for(const width of [320,1440])test(`ordinary equipment label drill restores its exact register disclosure at ${width}px`,async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.hostname==='127.0.0.1')return r.continue();
    outbound.push(url.origin);return r.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/products?country=US');
  const register=page.getByRole('region',{name:'AccessGUDID equipment and software labels'});
  await expect(register.getByRole('status')).toHaveText('18 selected label records in view');
  await context.setOffline(true);
  const list=register.getByRole('list',{name:'Individual AccessGUDID label records'});
  for(const row of exact){
    const before=new URL(page.url()).hash;
    const envelope=list.getByRole('listitem').filter({hasText:row.di});
    const summary=envelope.locator('details > summary').first();
    const card=envelope.getByRole('article',{name:'STA R Max®',exact:true});
    await summary.press('Space');
    await expect(card).toBeVisible();
    const fields=(label:string)=>card.getByText(label,{exact:true}).and(card.locator('dt')).locator('xpath=following-sibling::dd[1]');
    await expect(fields('Version or model text as filed')).toHaveText(row.model);
    await expect(fields('Catalogue number')).toHaveText('Explicitly null in the original record');
    await expect(fields('Device publication date')).toHaveText(row.published);
    await expect(fields('Public version')).toContainText(row.version);
    const opener=card.getByRole('link',{name:'Open this existing published DI finding'});
    await opener.press('Enter');
    const detail=page.getByRole('article',{name:'STA R Max® '+row.model,exact:true});
    await expect(detail).toBeFocused();
    await expect(detail).toContainText('The version/model field is not a catalogue reference.');
    await expect(detail.getByRole('heading',{name:/Same catalogue/})).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(url=>url.hash===before);
    await expect(opener).toBeFocused({timeout:2000});
    expect(new URL(page.url()).hash).toBe(before);
    await expect(card).toBeVisible();
    await expect(list.locator('li > details[open]')).toHaveCount(1);
    await page.goForward();
    await expect(detail).toBeFocused();
    await page.goBack();
    await expect(opener).toBeFocused();
    await summary.press('Space');
  }
  const search=page.getByRole('search').getByLabel('Search published evidence');
  await search.fill('03607450589788');
  await search.press('Enter');
  await expect(register.getByRole('status')).toHaveText('1 selected label record in view');
  const supporting=register.getByRole('article',{name:'STA-R Evolution® Expert Series'});
  await expect(supporting).toBeVisible();
  await expect(supporting.getByRole('link',{name:'Open this existing published DI finding'})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outbound).toEqual([]);
});
