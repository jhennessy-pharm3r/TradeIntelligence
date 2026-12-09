import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectQStatObstetricRegistries as select} from '../src/qstat-obstetric-registries.ts';
const r=(q='',jurisdiction='US',page='products',record='')=>({q,jurisdiction,page,record});
test('keeps exact obstetric protocols, enrollment and city lists separate from FDA review',()=>{
 const rows=select(r('QStat obstetrics'));
 assert.deepEqual(rows.map(x=>[x.key,x.protocol,x.registeredActualEnrollment,x.listedLocations.length]),[
  ['NCT05875987','HEMCS-044',50,1],['NCT06415760','HEMCS-047',129,3],['NCT06255496','HEMCS-048',296,6],
 ]);
 const ref=select(r('HEMCS-047'))[0];
 assert.equal(ref.registryResultsPosted,false);
 assert.deepEqual(ref.listedLocations.filter(x=>x.facility==='Unified Womens Clinical Research').map(x=>x.city),['Raleigh','Winston-Salem']);
 assert.equal(select(r('NCT06255496','US','regulation'))[0].completedAsReported,'2025-10-30');
});
test('research does not broaden to exact FDA filing, name-only city search, other markets or trade',()=>{
 for(const x of [r(),r('K251404'),r('Durham'),r('NCT05875987','GB'),r('qstat','US','organization'),r('qstat','US','trade'),r('NCT05875987','US','products','another-record')]) assert.deepEqual(select(x),[]);
});
