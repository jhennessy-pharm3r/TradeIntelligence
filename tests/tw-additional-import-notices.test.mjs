import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {twAdditionalImportNotices as rows,selectTwAdditionalImportNotices as select} from '../src/tw-additional-import-notices.ts';
import local from '../lanes/tw-fps-vwf-import-notices-20261208/receipt.json' with {type:'json'};
import owren from '../lanes/tw-owren-270902-20261208/receipt.json' with {type:'json'};
import projection from '../lanes/tw-stago-licence-tudid-20261208/source-projection.json' with {type:'json'};

test('three separate Taiwan affected reports match exact source facts and filed licence identity',()=>{
 const [o,f,v]=rows;
 assert.deepEqual([o.ref,o.lots[0],o.di,o.count],[owren.ref,owren.lot,owren.basic_di,owren.affected_imported_units]);
 assert.deepEqual([f,v].map(x=>[x.id,x.ref,x.lots,x.count,x.di,x.permit]),local.observations.map(x=>[x.notice,x.ref,x.lots,x.count,x.tudid_basic_di,x.permit]));
 assert.deepEqual(rows.map(x=>x.unit),['affected units','affected units','affected boxes']);
 assert.deepEqual(rows.map(x=>x.diAsFiled),[true,true,false]);
 for(const row of rows)assert.equal(projection.products.filter(x=>x.licence===row.permit&&x.model===row.ref&&x.basicDi===row.di).length,1);
});
test('exact Taiwan actions never broaden to parent/model look-alikes, other products or jurisdictions',()=>{
 for(const [q,id] of [['Taiwan notice 49233','49233'],['270902','49233'],['00527','50338'],['273636','50338'],['114710(RE)','23666']]){
  assert.deepEqual(select(parseRoute('#/trade?country=TW&q='+encodeURIComponent(q))).map(n=>n.id),[id]);
 }
 for(const hash of ['#/trade?country=US&q=00527','#/products?country=TW&q=00516','#/products?country=TW&q=020967','#/organization?country=TW&q=270902','#/trade?country=TW&q=01191']){
  assert.deepEqual(select(parseRoute(hash)),[]);
 }
});
