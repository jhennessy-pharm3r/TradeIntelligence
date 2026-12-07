import {test} from 'node:test';
import assert from 'node:assert/strict';
import release from '../public/data/release.json' with {type:'json'};
import {antiXaRecallComparison,antiXaComparisonRoute} from '../src/anti-xa-recall-comparison.ts';

const route=(q='RA-77769',jurisdiction='',page='products',record='')=>({page,q,jurisdiction,record});
test('RA-77769 shows five Canadian entries and the four existing FDA records, not five US recalls',()=>{
 const a=antiXaRecallComparison(route(),release);
 assert.deepEqual(a.rows.map(r=>r.ref),['00311US','00322US','00674','58104','59004']);
 assert.deepEqual(a.rows.map(r=>r.match),['direct','direct','direct','device-id','canada']);
 assert.deepEqual(a.rows.flatMap(r=>r.us?.recallNumber??[]),['Z-2474-2025','Z-2475-2025','Z-2476-2025','Z-2473-2025']);
 assert.equal(a.rows.at(-1).us,null);
 assert.equal(a.identity.deviceId,'03607450581041');
 assert.equal(a.usInitiated,'2025-07-21');
 assert.equal(a.usPosted,'2025-08-28');
 assert.deepEqual(antiXaComparisonRoute(),route('RA-77769','','regulation'));
});
test('exact country and model filters are bounded',()=>{
 const ca=antiXaRecallComparison(route('97287','CA'),release);
 assert.equal(ca.rows.length,5);
 assert.ok(ca.rows.every(r=>r.us===null));
 assert.equal(ca.showUs,false);
 const us=antiXaRecallComparison(route('RA-77769','US'),release);
 assert.equal(us.showCa,false);
 assert.equal(us.rows.length,4);
 assert.ok(us.rows.every(r=>r.us?.eventId==='97287'));
 assert.deepEqual(antiXaRecallComparison(route('59004','CA'),release).rows.map(r=>r.ref),['59004']);
 for(const r of [route('59004','US'),route('5810'),route('RA-777'),route('RA-77769','JP'),route('RA-77769','','evidence'),route('RA-77769','','products','other')])
  assert.equal(antiXaRecallComparison(r,release),undefined);
});
test('the FDA-to-58104 bridge needs the exact original-byte AccessGUDID identity witness',()=>{
 const without={claims:release.claims,sources:release.sources.filter(x=>x.id!=='gudid-03607450581041')};
 assert.equal(antiXaRecallComparison(route('58104','US'),without),undefined);
 assert.equal(antiXaRecallComparison(route('58104','CA'),without).rows[0].ref,'58104');
 assert.equal(antiXaRecallComparison(route('00311US','US'),without).rows[0].match,'direct');
});
