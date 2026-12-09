import test from 'node:test';
import assert from 'node:assert/strict';
import {asserachromRecallComparison as select} from '../src/asserachrom-recall-comparison.ts';
const route={page:'regulation',q:'271288',jurisdiction:'',record:''};

test('Asserachrom exact lot returns one notice per reporting authority with separate identity scopes',()=>{
 const selected=select(route);
 assert.deepEqual(selected.records.map(r=>r.reference),['Z-1084-2026','RA-81397','2025121247']);
 assert.equal(selected.date,'2025-12-15');
 assert.equal(select({...route,jurisdiction:'CA'}).records[0].match,'Catalogue number and lot; no UDI printed');
 assert.deepEqual(select({...route,q:'00615',jurisdiction:'DK'}).records.map(r=>r.country),['DK']);
 assert.equal(select({...route,jurisdiction:'BR'}),undefined);
 assert.equal(select({...route,q:'273230'}),undefined);
 assert.equal(select({...route,page:'trade'}),undefined);
 assert.equal(select({...route,record:'not-a-case'}),undefined);
});
