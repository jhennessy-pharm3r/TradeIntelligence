import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const j=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
test('Taiwan supplemental licence and exact three UDI links preserve filing grain',()=>{
 const r=j('lanes/j-i-tw-recall-udi-crosswalk-20261210/receipt.json');
 const d=j('lanes/j-i-tw-recall-udi-reader/runtime.json');
 assert.deepEqual(d.relatedDi,r.exactCrosswalk.map(x=>({basicDi:x.usNlmPrimaryDi,model:x.usNlmVersionOrModel,licence:x.TaiwanDevice.licence,record:x.TaiwanDevice.logicalRecord,nlm:x.usNlmPage,usRecall:x.fdaProductRecordUs})));
 assert.deepEqual(d.latest,r.taiwanNamedCohortDelta);
 assert.equal(d.latest.newSourceRows.length,2);
 assert.equal(new Set(d.latest.newSourceRows.map(x=>x.licence)).size,1);
 assert.equal(d.latest.udiExactLicenceKeyRowsInThisSnapshot,0);
 assert.equal(j('public/data/release.json').claims.length,122);
});
