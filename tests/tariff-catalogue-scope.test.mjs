import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseTariffCatalogue,selectTariffCatalogue,tariffCatalogueHref} from '../src/market/tariff-catalogue-scope.ts';

const row=(code,description='Ordinary fixture',chapter='29')=>({code,description,chapter});
const normal=row('2918.99.3000');
const run=(rows,hash)=>selectTariffCatalogue(rows,parseTariffCatalogue(hash));

test('catalogue owns bounded shareable typed filters, page and one dotted code',()=>{
 const hash='#/tariffs?q=a%26b%3Fc&chapter=29&page=2&code=2918.99.3000';
 assert.equal(tariffCatalogueHref(parseTariffCatalogue(hash+'&unknown=not-retained')),hash);
 assert.deepEqual(parseTariffCatalogue('#/tariffs'),{q:'',chapter:'',page:null,code:null,invalidScope:false,invalidCode:false});
 for(const bad of ['code=2918993000','code=2918.99.3000&code=2918.99.3000','code=2918.99.3000&code=3001.00.0000','code=','code=2918.99.3000%0A'])
   assert.equal(run([normal],'#/tariffs?'+bad).detail.kind,'invalid',bad);
 for(const bad of ['chapter=99','page=2.0','page=0','page=99999999999999999','page=1&page=2','chapter=29&chapter=30','q=a&q=b','q=a%00b','q='+('x'.repeat(161))]){
   const rejected=run([normal],'#/tariffs?code=2918.99.3000&'+bad);
   assert.equal(rejected.detail.kind,'invalid',bad);
   assert.deepEqual(rejected.filtered,[],bad);
   assert.deepEqual(rejected.shown,[],bad);
 }
});

test('selection preserves qualified rows and requires a globally unique, in-scope exact code',()=>{
 const sameCode={...normal,description:'Different ordinary fixture',chapter:'30'};
 const ambiguous=run([normal,sameCode],'#/tariffs?chapter=29&code=2918.99.3000');
 assert.equal(ambiguous.detail.kind,'duplicate');
 assert.equal(ambiguous.shown.length,1);
 assert.equal(ambiguous.shown[0].selectable,false);
 assert.equal(run([normal,normal],'#/tariffs?code=2918.99.3000').detail.kind,'duplicate');
 assert.equal(run([normal],'#/tariffs?chapter=30&code=2918.99.3000').detail.kind,'outside');
 assert.equal(run([normal],'#/tariffs?q=does-not-match&code=2918.99.3000').detail.kind,'outside');
 assert.equal(run([normal],'#/tariffs?code=2918.99.3001').detail.kind,'missing');
 assert.deepEqual(run([normal],'#/tariffs?q=2918993000&chapter=29&code=2918.99.3000').detail,{kind:'exact',row:normal});
});

test('legacy code-only opens its matching page while an explicitly contradictory page fails closed',()=>{
 const list=Array.from({length:25},(_,i)=>row('2918.98.'+String(i).padStart(4,'0'))).concat(normal);
 const legacy=run(list,'#/tariffs?code=2918.99.3000');
 assert.equal(legacy.page,2);
 assert.deepEqual(legacy.detail,{kind:'exact',row:normal});
 assert.equal(legacy.shown[0].sourceIndex,25);
 assert.equal(run(list,'#/tariffs?page=1&code=2918.99.3000').detail.kind,'outside');
 assert.equal(run(list,'#/tariffs?page=9&code=2918.99.3000').detail.kind,'outside');
 const stale=run(list,'#/tariffs?page=9');
 assert.equal(stale.page,2);assert.equal(stale.filtered.length,26);assert.equal(stale.shown.length,1);
 const none=run(list,'#/tariffs?q=no&page=5');
 assert.equal(none.page,1);assert.equal(none.pages,1);assert.equal(none.filtered.length,0);
});

test('invalid saved filters alone cannot broaden a table or its export projection',()=>{
 const rows=[normal,row('3001.00.0000','Other fixture','30')];
 for(const bad of ['q=2918993000&q=nonexistent','chapter=29&chapter=30','page=0','q=2918993000&chapter=nope','page=1&page=2']){
   const rejected=run(rows,'#/tariffs?'+bad);
   assert.equal(rejected.detail.kind,'none',bad);
   assert.equal(rejected.filtered.length,0,bad);
   assert.equal(rejected.shown.length,0,bad);
 }
 assert.equal(run(rows,'#/tariffs?q=2918993000').filtered.length,1);
 assert.equal(run(rows,'#/tariffs?q=nonexistent').filtered.length,0);
});
