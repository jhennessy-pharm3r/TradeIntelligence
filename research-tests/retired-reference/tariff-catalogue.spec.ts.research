import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';

for(const width of [320,1440])test(`tariff scope, pager and exact code round trip on ${width}px`,async({page,context,baseURL})=>{
 const outbound:string[]=[];
 await context.route('**/*',route=>{if(new URL(route.request().url()).origin===new URL(baseURL!).origin)return route.continue();outbound.push(route.request().url());return route.abort();});
 await page.setViewportSize({width,height:900});
 await page.goto('/#/overview');
 await page.getByRole('link',{name:'Tariff reference',exact:true}).press('Enter');
 await expect(page.getByRole('heading',{name:'Tariff reference intelligence',exact:true})).toBeVisible();
 const catalogue=page.getByRole('region',{name:'Search pharmaceutical HTSUS reference',exact:true});
 const chapter=page.getByRole('combobox',{name:'Chapter',exact:true});
 const codeSearch=page.getByRole('textbox',{name:'Code or description'});
 const pager=catalogue.getByRole('status');
 await expect(pager).toHaveText('149 matching reference codes · Page 1 of 6');
 await chapter.selectOption('29');
 await expect(page).toHaveURL(/#\/tariffs\?chapter=29$/);
 await codeSearch.fill('29');
 await expect(pager).toHaveText('72 matching reference codes · Page 1 of 3');
 await codeSearch.press('Enter');
 await expect(page).toHaveURL(/#\/tariffs\?q=29&chapter=29$/);
 await catalogue.getByRole('button',{name:'Next',exact:true}).press('Enter');
 const scope='#/tariffs?q=29&chapter=29&page=2';
 await expect(page).toHaveURL('/'+scope);
 await expect(pager).toHaveText('72 matching reference codes · Page 2 of 3');
 const download=async()=>{
   const [file]=await Promise.all([page.waitForEvent('download'),catalogue.getByRole('button',{name:'Export reference CSV'}).press('Enter')]);
   expect(file.suggestedFilename()).toBe('pharm3r-tariff-reference.csv');
   return readFile((await file.path())!);
 };
 const csv=await download();
 expect(csv.toString().trimEnd().split('\r\n')).toHaveLength(73);
 await codeSearch.fill('unsubmitted-draft');
 const first=catalogue.getByRole('table').getByRole('link').first();
 const code=(await first.textContent())!;
 const opener=catalogue.getByRole('link',{name:code,exact:true});
 const detail=scope+'&code='+code;
 await expect(opener).toHaveAttribute('href',detail);
 await opener.press('Enter');
 await expect(page).toHaveURL('/'+detail);
 const heading=page.locator('#tariff-code-detail');
 await expect(heading).toContainText(code);
 await expect(heading).toBeFocused();
 await expect(codeSearch).toHaveValue('29');
 await expect(page.getByRole('link',{name:'Close code detail'})).toHaveAttribute('href',scope);
 await expect(page.getByText('A blank is not zero.',{exact:false})).toBeVisible();
 await page.reload();
 await expect(heading).toBeFocused();
 await expect(pager).toHaveText('72 matching reference codes · Page 2 of 3');
 await expect(codeSearch).toHaveValue('29');
 await expect(chapter).toHaveValue('29');
 expect(await download()).toEqual(csv);
 await page.goBack();
 await expect(page).toHaveURL('/'+scope);
 await expect(opener).toBeFocused();
 await opener.press('Enter');
 await expect(heading).toBeFocused();
 await page.getByRole('link',{name:'Close code detail'}).press('Enter');
 await expect(page).toHaveURL('/'+scope);
 await expect(opener).toBeFocused();
 await page.goBack();
 await expect(heading).toBeFocused();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 expect(outbound).toEqual([]);
});

test('tariff search retains its exact original code and rejects contradictory or duplicate deep links',async({page})=>{
 await page.goto('/#/tariffs');
 await page.getByRole('combobox',{name:'Chapter',exact:true}).selectOption('29');
 const input=page.getByRole('textbox',{name:'Code or description'});
 await input.fill('2918993000');
 await input.press('Enter');
 const code=page.getByRole('link',{name:'2918.99.3000',exact:true});
 await code.press('Enter');
 await expect(page.getByRole('heading',{name:'2918.99.3000 · Drugs',exact:true})).toBeFocused();
 for(const suffix of ['page=99&code=2918.99.3000','chapter=30&code=2918.99.3000','code=2918.99.3000&code=2918.99.3000','code=2918993000','code=9999.99.9999']){
  await page.goto('/#/tariffs?'+suffix);
  await expect(page.getByRole('heading',{name:'Code detail unavailable',exact:true})).toBeFocused();
  await expect(page.getByRole('heading',{name:'2918.99.3000 · Drugs',exact:true})).toHaveCount(0);
 }
 await page.goto('/#/tariffs?code=2918.99.3000');
 await expect(page.getByRole('heading',{name:'2918.99.3000 · Drugs',exact:true})).toBeFocused();
 await expect(code).toHaveAttribute('aria-current','true');
 const close=page.getByRole('link',{name:'Close code detail'});
 const scope=(await close.getAttribute('href'))!;
 await close.press('Enter');
 await expect(page).toHaveURL('/'+scope);
 await expect(code).toBeFocused();
 await input.fill('no-catalogue-match-test');
 await input.press('Enter');
 await expect(page.getByText('No reference codes match these filters in the selected snapshot.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Next',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'Reset filters'}).press('Enter');
 await expect(page).toHaveURL('/#/tariffs');
 await expect(input).toHaveValue('');
});

for(const width of [320,1440])test(`invalid tariff scope cannot widen rows or CSV at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 const catalogue=page.getByRole('region',{name:'Search pharmaceutical HTSUS reference',exact:true});
 const status=catalogue.getByRole('status');
 const table=catalogue.getByRole('table');
 const csv=catalogue.getByRole('button',{name:'Export reference CSV',exact:true});
 const input=catalogue.getByRole('textbox',{name:'Code or description'});
 for(const invalid of [
   'q=2918993000&q=nonexistent','chapter=29&chapter=30','page=0','q=2918993000&chapter=nope&code=2918.99.3000',
 ]){
   await page.goto('/#/tariffs?'+invalid);
   await expect(catalogue.getByRole('alert')).toContainText('No rows are shown or available to download.');
   await expect(status).toHaveText('Catalogue scope unavailable');
   await expect(table.locator('tbody tr')).toHaveCount(0);
   await expect(csv).toBeDisabled();
   await expect(catalogue.getByRole('combobox',{name:'Chapter',exact:true})).toBeDisabled();
   await expect(page.getByRole('link',{name:'Close code detail',exact:true})).toHaveCount(0);
   if(invalid.startsWith('q=2918993000&q=')){
     await expect(catalogue.getByRole('button',{name:'Search catalogue',exact:true})).toBeDisabled();
     await input.press('Enter');
     await expect(page).toHaveURL('/#/tariffs?'+invalid);
   }
   await expect(page.getByRole('heading',{name:'2918.99.3000 · Drugs',exact:true})).toHaveCount(0);
 }
 await input.fill('2918993000');
 await input.press('Enter');
 await expect(page).toHaveURL('/#/tariffs?q=2918993000');
 await expect(catalogue.getByRole('alert')).toHaveCount(0);
 await expect(table.locator('tbody tr')).toHaveCount(1);
 await expect(csv).toBeEnabled();
 const [file]=await Promise.all([page.waitForEvent('download'),csv.press('Enter')]);
 expect((await readFile((await file.path())!)).toString().trimEnd().split('\r\n')).toHaveLength(2);
 await page.goBack();
 await expect(csv).toBeDisabled();
 await expect(table.locator('tbody tr')).toHaveCount(0);
 await catalogue.getByRole('button',{name:'Reset filters',exact:true}).press('Enter');
 await expect(page).toHaveURL('/#/tariffs');
 await expect(status).toHaveText('149 matching reference codes · Page 1 of 6');
 await expect(csv).toBeEnabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

for(const width of [320,1440])test(`retained tariff links to Stago Trade and keeps its scope on Back at ${width}px`,async({page,context,baseURL},info)=>{
 const origin=new URL(baseURL!).origin;
 const outside:string[]=[];
 await context.route('**/*',route=>{
  const target=new URL(route.request().url());
  if(target.origin===origin)return route.continue();
  outside.push(target.origin);return route.abort();
 });
 await page.setViewportSize({width,height:900});
 const tariff=page.locator('.tariff-catalogue');
 const hash='#/tariffs?q=2918993000&chapter=29';
 await page.goto('/'+hash);
 await expect(tariff.locator('a[href^="#/market"]')).toHaveCount(0);
 const cta=tariff.getByRole('link',{name:'Stago trade evidence ↗',exact:true});
 await expect(cta).toHaveAttribute('href','#/trade');
 await expect(tariff.getByRole('region',{name:'Tariff catalogue metrics',exact:true})).toHaveCSS('display','grid');
 const table=tariff.locator('.market-table-scroll');
 await expect(table).toHaveCSS('max-height','580px');
 await expect(table.getByRole('link',{name:'2918.99.3000',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.screenshot({path:info.outputPath('tariff-stago-'+width+'.png')});
 await cta.press('Enter');
 await expect(page).toHaveURL('/#/trade');
 await expect(page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'})).toBeVisible();
 await page.goBack();
 await expect(page).toHaveURL('/'+hash);
 await expect(tariff.getByRole('textbox',{name:'Code or description'})).toHaveValue('2918993000');
 await expect(tariff.getByRole('combobox',{name:'Chapter',exact:true})).toHaveValue('29');
 await expect(table.getByRole('link',{name:'2918.99.3000',exact:true})).toBeVisible();
 expect(outside).toEqual([]);
});
