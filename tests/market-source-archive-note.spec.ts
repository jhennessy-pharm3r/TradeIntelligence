import {expect,test,type BrowserContext} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const receipt=JSON.parse(readFileSync('lanes/c03-market-archive-denominator/receipt.json','utf8'));
const shaOf=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
const auditMatches=shaOf('dist/data/market-index.json')===receipt.input_sha256['market-index.json']&&
 shaOf('src/stago-history/runtime.json')===receipt.input_sha256.historicalProjection;


const heading='Two selections, one reported archive scan';
async function intercept(context:BrowserContext,baseURL:string){
 const outside:string[]=[],paths:string[]=[];
 const origin=new URL(baseURL).origin;
 await context.route('**/*',route=>{
   const target=new URL(route.request().url());
   if(target.origin===origin){paths.push(target.pathname);return route.continue();}
   outside.push(target.origin);return route.abort();
 });
 return {outside,paths};
}

for(const width of [320,1440])test(`Market source note stays separate from its scoped CSV at ${width}px`,async({page,context,baseURL})=>{
 const {outside,paths}=await intercept(context,baseURL!);
 await page.setViewportSize({width,height:900});
 await page.goto('/#/market?period=2026-08&origin=FR&view=records');
 const scope=page.getByRole('region',{name:'Market cohort metrics',exact:true});
 await expect(scope).toBeVisible();
 const before=await scope.textContent();
 expect(before).not.toContain('291,602');
 const scopes=page.getByRole('navigation',{name:'Market workspaces',exact:true});
 const output=page.getByRole('button',{name:'Export cohort CSV',exact:true});
 const csv=async()=>{
   const [file]=await Promise.all([page.waitForEvent('download'),output.press('Enter')]);
   expect(file.suggestedFilename()).toBe('pharm3r-fda-market-intersections.csv');
   return readFile((await file.path())!);
 };
 const original=await csv();
 expect(original.toString().trimEnd().split('\r\n').length).toBeGreaterThan(1);
 const note=page.getByRole('region',{name:heading,exact:true});
 await expect(note).toHaveCount(0);
 await context.setOffline(true);
 await scopes.getByRole('link',{name:'Source coverage',exact:true}).press('Enter');
 await expect(page).toHaveURL(/#\/market\?.*view=sources$/);
 const params=new URLSearchParams(new URL(page.url()).hash.split('?')[1]);
 expect(Object.fromEntries(params)).toEqual({period:'2026-08',origin:'FR',view:'sources'});
 if(auditMatches){
   await expect(note).toBeVisible();
   for(const text of [
     'pinned August–October 2026 comparison','same 13 reviewed-upstream archive members','40,039,504 rows across all industries. Count that scan once.',
     '291,602 FDA product-line occurrences','153 occurrences at selected manufacturer IDs as filed, outside that Market selection',
     'fixed audit counts, not live Company totals','Do not add the two selections.',
     'not independently replayed','not a line-level match, evidence of company absence, or a shipment count.',
   ])await expect(note).toContainText(text);
   const link=note.getByRole('link',{name:'Read the pinned comparison receipt (new tab)',exact:true});
   await expect(note.getByRole('link')).toHaveCount(1);
   await expect(link).toHaveAttribute('href','https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/502c9bc0f59e7e74a50323e8d60eb4de018fcb16/lanes/c03-market-archive-denominator/receipt.json');
   await expect(link).toHaveAttribute('rel','noreferrer');
 }else await expect(note).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Source archive inventory',exact:true})).toBeVisible();
 await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(3);
 await expect.poll(()=>scope.textContent()).toBe(before);
 expect(await csv()).toEqual(original);
 await page.goBack();
 await expect(note).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Grouped FDA source observations'})).toBeVisible();
 expect(await csv()).toEqual(original);
 expect(paths.filter(path=>path.startsWith('/data/')).sort()).toEqual(['/data/market-2026-08.json','/data/market-index.json']);
 expect(outside).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

test('a Market index byte mismatch cannot expose the source note or counts',async({page})=>{
 await page.route('**/data/market-index.json?*',async route=>{
   const upstream=await route.fetch();
   await route.fulfill({response:upstream,body:(await upstream.text())+' '});
 });
 await page.goto('/#/market?period=2026-08&view=sources');
 await expect(page.getByRole('alert')).toContainText('No counts are published for the failed view.');
 await expect(page.getByRole('region',{name:heading,exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Export cohort CSV',exact:true})).toHaveCount(0);
});
