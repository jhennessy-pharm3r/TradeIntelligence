import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {selectQuantraUnihaFrameworks as select,quantraUnihaFrameworks as records} from '../src/quantra-uniha-frameworks.ts';
test('scopes the two UniHA arrangements without promoting a Réunion purchase or another lot',()=>{
 const run=(q,country='FR',page='products')=>select(parseRoute('#/'+page+'?country='+country+'&q='+encodeURIComponent(q))).map(x=>x.market);
 assert.deepEqual(run('Réunion'),['239456','239770']);
 assert.deepEqual(run('Quantra'),['239456','239770']);
 assert.deepEqual(run('Quantra',''),[]);
 assert.deepEqual(run('M_2792'),['239456']);
 assert.deepEqual(run('#239770'),['239770']);
 for(const q of ['199379','qLabs Plus','Lot 15','23945','3000000028',''])assert.deepEqual(run(q),[],q);
 assert.deepEqual(run('Réunion','JP'),[]);
 assert.deepEqual(run('Réunion','FR','regulation'),[]);
 assert.deepEqual(records.map(x=>[x.start,x.end]),[['2023-06-23','2027-05-22'],['2023-12-01','2027-11-30']]);
 assert.equal(records[0].lot,22);
 assert.ok(!('lot' in records[1]));
});
