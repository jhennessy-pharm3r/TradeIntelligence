import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {buildProduct360} from '../src/product-360.ts';
import {productAnalytics} from '../src/product-analytics.ts';
import type {Release} from '../src/model.ts';

const release:Release=JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url),'utf8'));
test('Product 360 exact FDA and catalogue dossiers reuse source readers and obey jurisdiction',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/#/products?q=K000528&country=US');
 const profile=page.getByRole('region',{name:'Product 360 source dossier'});
 const app=profile.getByRole('article',{name:'FDA application dossier K000528'});
 await expect(app).toContainText('Sigma Diagnostics, Inc.');
 await expect(app).toContainText('TriniCLOT Lupus Confirm');
 await app.getByRole('link',{name:'Open FDA listing combination'}).click();
 const table=page.getByRole('region',{name:'FDA registration and listing directory'});
 await expect(table.locator('[data-analytical-row]')).toHaveCount(1);
 await expect(table.locator('[data-analytical-row="registration-index-0313"]')).toBeVisible();
 await page.goto('/#/products?q=00801&country=VN');
 const ref=profile.getByRole('article',{name:'Catalogue reference dossier 00801'});
 await expect(ref).toContainText('Indexed material observation');
 await expect(ref).not.toContainText('FDA application dossier');
 await page.goto('/#/products?q=K000528&country=CA');
 await expect(profile).toHaveCount(0);
});

for(const width of [320,1440])test(`Product 360 catalogue gate, exact facility and reported REF guidance at ${width}px`,async({page,context})=>{
 const outside:string[]=[];
 await context.route('**/*',r=>{
   const host=new URL(r.request().url()).hostname;
   if(host==='127.0.0.1')return r.continue();
   outside.push(host);return r.abort();
 });
 await page.setViewportSize({width,height:900});
 const profile=page.getByRole('region',{name:'Product 360 source dossier'});
 await page.goto('/#/products?q=00801&country=VN');
 const ref=profile.getByRole('article',{name:'Catalogue reference dossier 00801'});
 await expect(ref).toContainText('Indexed material observation');
 await expect(ref).toContainText('No reviewed catalogue edition is shown in this evidence scope.');
 await expect(ref.getByRole('link',{name:'Open source record or register',exact:true})).toHaveCount(0);
 await expect(ref.getByRole('link',{name:'Open Catalogue edition',exact:true})).toHaveCount(0);
 const scopedSource=ref.getByRole('link',{name:'Open Indexed material',exact:true}).first();
 await expect(scopedSource).toHaveAttribute('href','#/products?country=VN&record=product-vn-indexed-insert-00801');
 await context.setOffline(true);
 await scopedSource.press('Enter');
 await expect(page).toHaveURL(/country=VN&record=product-vn-indexed-insert-00801$/);
 await page.goBack();
 await expect(page).toHaveURL('/#/products?q=00801&country=VN');
 await expect(ref).toBeVisible();
 await page.goto('/#/products?q=00801');
 await expect(ref).toContainText('This is a reference dossier, not a source document.');
 await expect(ref.getByRole('link',{name:'Open source record or register',exact:true})).toHaveCount(0);
 const edition=ref.getByRole('link',{name:'Open Catalogue edition',exact:true}).first();
 await expect(edition).toHaveAttribute('href','#/products?record=product-sta-maxi-reducer');
 await edition.press('Enter');
 await expect(page).toHaveURL(/record=product-sta-maxi-reducer$/);
 await page.goBack();
 await expect(page).toHaveURL('/#/products?q=00801');
 await expect(ref).toBeVisible();
 const catalogue=productAnalytics(release,{page:'products',q:'',jurisdiction:'',record:''})?.cohorts.find(c=>c.id==='catalogue');
 const admitted=new Set(catalogue?.rows.map(r=>r.canonicalClaimId));
 const excluded=release.claims.filter(c=>c.catalogueScope&&!admitted.has(c.id));
 const refs=new Set(excluded.map(c=>c.originalId));
 expect(refs.size).toBe(11);
 for(const q of refs){
   await page.goto('/#/products?q='+encodeURIComponent(q));
   await expect(profile.getByRole('article',{name:'Catalogue reference dossier '+q,exact:true})).toHaveCount(0);
 }
 const held=excluded[0];
 await page.goto('/#/products?country='+held.jurisdiction+'&record='+held.id);
 await expect(profile).toHaveCount(0);

 await page.goto('/#/products?q=3003943960&country=US');
 const facility=profile.getByRole('article',{name:'Reported establishment dossier 3003943960'});
 const facilityLink=facility.getByRole('link',{name:'Open source record or register'});
 await expect(facilityLink).toHaveAttribute('href','#/organization?country=US&record=fda-facility-3003943960');
 await facilityLink.press('Enter');
 await expect(page.getByRole('region',{name:'FDA facility address records',exact:true}).getByRole('article')).toContainText('3003943960');
 await expect(page.locator('[data-selected-fda-name]')).toHaveCount(0);
 await page.goBack();
 await expect(facility).toBeVisible();

 const reported=[...buildProduct360(release).nodes.values()].filter(n=>n.kind==='reported-ref');
 expect(reported).toHaveLength(3);
 for(const n of reported){
   await page.goto('/#/products?q='+encodeURIComponent(n.identifier)+'&country=US');
   const dossier=profile.getByRole('article',{name:'Labeler-reported REF '+n.identifier,exact:true});
   await expect(dossier).toContainText('A separate catalogue record is not verified for this labeler-reported REF.');
   await expect(dossier.getByRole('link',{name:'Open source record or register'})).toHaveCount(0);
   await expect(dossier.getByRole('link',{name:'Open Device identifier dossier',exact:true}).first()).toBeVisible();
 }
 expect(outside).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});


test('Exact DSRV and Tcoag listing tokens remain separate and reverse navigate',async({page})=>{
 await page.goto('/#/products?q=00973&country=US');
 const profile=page.getByRole('region',{name:'Product 360 source dossier'});
 const articles=profile.getByRole('article',{name:'FDA listing reference token 00973',exact:true});
 await expect(articles).toHaveCount(2);
 const dsrv=articles.filter({hasText:'DSRV, INC.'});
 await expect(dsrv).toContainText('manufacturer catalogue identity is not established');
 await expect(profile.getByRole('article',{name:'Catalogue reference dossier 00973',exact:true})).toHaveCount(0);
 await dsrv.getByRole('link',{name:'Open FDA listing combination',exact:true}).click();
 await expect(page.getByRole('region',{name:'FDA registration and listing directory'}).locator('[data-analytical-row="registration-index-0332"]')).toBeVisible();
 await page.goBack();await expect(articles).toHaveCount(2);
 await page.goto('/#/products?q=00973&country=CA');await expect(articles).toHaveCount(0);
});
