import assert from 'node:assert/strict';
import test from 'node:test';
import witness from '../lanes/g-shipment-original-replay/witness.json' with {type:'json'};
import batch from '../lanes/g-shipment-original-replay/batch-witness.json' with {type:'json'};
import projection from '../src/trade-lines/receipt.json' with {type:'json'};
import {originalReplay,verifyOriginalReplay,verifyBatchReplay,replayStatus} from '../src/trade-lines/original-replay.ts';
test('direct original replay stays bounded to verified receipt and exact month/hash',()=>{
  assert.equal(originalReplay.monthCount,4);assert.equal(originalReplay.selectedCount,379);assert.equal(originalReplay.rowsScanned,15582494);assert.equal(originalReplay.currentRuleMonths,3);assert.equal(originalReplay.currentRuleSelected,271);assert.equal(originalReplay.canonicalAdmissions,0);
  assert.equal(replayStatus('2021-09',witness.archives[0].archiveSha256),'Original ZIP and selected fields checked');
  assert.equal(replayStatus('2021-09','0'.repeat(64)),'Upstream-reported; original not replayed here');
  assert.equal(replayStatus('2021-08',witness.archives[0].archiveSha256),'Upstream-reported; original not replayed here');
  for(const edit of [x=>x.reuseCleared=true,x=>x.canonicalAdmissions=108,x=>x.independentSelectionRecall=true,x=>x.acquisition.artifactZipSha256='0'.repeat(64),x=>x.archives[0].selectedFieldLocatorsChecked=109,x=>x.archives[0].archiveSha256='0'.repeat(64)]){
    const changed=structuredClone(witness);edit(changed);
    assert.throws(()=>verifyOriginalReplay(changed,projection),/mismatch/);
  }
});

test('three additional original months require exact acquisition and current-rule receipt',()=>{
  const checked=verifyBatchReplay(batch,projection);assert.equal(checked.length,3);
  assert.ok(checked.every(a=>a.currentRuleChecked&&a.acquisitionRun===batch.acquisition.run));
  for(const edit of [x=>x.selectionPolicy.aliasCount=28,x=>x.archives[1].currentRuleAudit.classificationDrift=1,x=>x.archives[0].archiveSha256='0'.repeat(64),x=>x.archives[1].month='2021-09',x=>x.reuseCleared=true,x=>x.archives[1].rowsScanned=0,x=>x.acquisition.artifactZipSha256='0'.repeat(64)]){
    const changed=structuredClone(batch);edit(changed);assert.throws(()=>verifyBatchReplay(changed,projection),/mismatch/);
  }
});
