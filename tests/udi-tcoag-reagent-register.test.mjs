import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tcoagReagentLabelRows as get} from '../src/udi-tcoag-reagent-register.ts';
const route=(q='',jurisdiction='US',page='products',record='')=>({q,jurisdiction,page,record});
test('eleven exact reagent records preserve separate filed fields and dates',()=>{
 const rows=get(route()); assert.equal(rows.length,11); assert.equal(new Set(rows.map(x=>x.identity.primaryDi)).size,11);
 const [s]=get(route('T1202'));
 assert.deepEqual([s.identity.primaryDi,s.identity.catalogNumber,s.identity.publicVersionDate,s.distribution.end,s.access.bytes],['05391521420305',null,'2026-01-07','2024-12-14',2600]);
 assert.equal(s.access.keyUrl.split('record_key=')[1],s.identity.publicDeviceRecordKey);
 assert.equal(get(route('T1106'))[0].distribution.end,'2022-03-20');
 for(const q of ['T1104','T1201'])assert.equal(get(route(q))[0].distribution.end,null);
 for(const q of ['T1212','T120','0539152142','81457600016'])assert.deepEqual(get(route(q)),[]);
 assert.deepEqual(get(route('T1202','BR')),[]);
 assert.deepEqual(get(route('T1202','US','trade')),[]);
 assert.deepEqual(get(route('T1202','US','products','an-existing-id')),[]);
 assert.deepEqual(get(route('T1202'),'DIAGNOSTICA STAGO'),[]);
});
