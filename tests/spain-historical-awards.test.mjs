import assert from 'node:assert/strict';
import {test} from 'node:test';
import {historicalSpainAwards as rows,selectHistoricalSpainAwards as get} from '../src/organization-procurement/spain-historical-awards.ts';
const q=(q='',jurisdiction='ES',page='organization',record='')=>({q,jurisdiction,page,record});
test('historical procurement cases retain separate keys even when lot number or amount repeats',()=>{
 assert.deepEqual(get(q()),rows);
 assert.equal(rows.length,5);
 assert.equal(new Set(rows.map(a=>a.key)).size,5);
 assert.equal(new Set(rows.map(a=>a.caseRef)).size,5);
 assert.deepEqual(rows.filter(a=>a.lot===4).map(a=>[a.key,a.netCents]),[['cli-2013',63661476],['cerdanya-2017',2421810]]);
 assert.equal(get(q('Madrid')).length,2);
 assert.equal(get(q('7/21'))[0].grossCents,8207170);
 assert.equal(get(q('3/17'))[0].netCents,undefined);
 assert.equal(get(q('3/17'))[0].grossCents,5917091);
 assert.equal(get(q('BOE-B-2021-19444'))[0].lot,10);
 assert.equal(get(q('B86141009')).length,2);
 for(const a of rows) {
   assert.ok(a.awarded<=a.formalized&&a.formalized<=a.published);
   for(const e of a.sources)assert.equal(new URL(e.href).protocol,'https:');
 }
});
test('no generic, later lot, wrong country, workspace or finding route broadens scope',()=>{
 for(const s of ['4','lot 4','Stago','11/26','4610018054','sthemO 301'])assert.deepEqual(get(q(s)),[]);
 assert.deepEqual(get(q('','')),[]);
 assert.deepEqual(get(q('CLI 1/13','FR')),[]);
 assert.deepEqual(get(q('CLI 1/13','ES','products')),[]);
 assert.deepEqual(get(q('CLI 1/13','ES','organization','another-id')),[]);
 assert.equal(get(q('Puigcerda','ES')).length,1);
});
