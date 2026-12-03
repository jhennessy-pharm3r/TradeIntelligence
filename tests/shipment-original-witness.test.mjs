import assert from 'node:assert/strict';
import test from 'node:test';
import witness from '../lanes/g-shipment-original-replay/witness.json' with {type:'json'};
import projection from '../src/trade-lines/receipt.json' with {type:'json'};
import {originalReplay,verifyOriginalReplay,replayStatus} from '../src/trade-lines/original-replay.ts';
test('direct original replay stays bounded to verified receipt and exact month/hash',()=>{
  assert.equal(originalReplay.monthCount,1);assert.equal(originalReplay.selectedCount,108);assert.equal(originalReplay.canonicalAdmissions,0);
  assert.equal(replayStatus('2021-09',witness.archives[0].archiveSha256),'Original ZIP and selected fields checked');
  assert.equal(replayStatus('2021-09','0'.repeat(64)),'Upstream-reported; original not replayed here');
  assert.equal(replayStatus('2021-08',witness.archives[0].archiveSha256),'Upstream-reported; original not replayed here');
  for(const edit of [x=>x.reuseCleared=true,x=>x.canonicalAdmissions=108,x=>x.independentSelectionRecall=true,x=>x.acquisition.artifactZipSha256='0'.repeat(64),x=>x.archives[0].selectedFieldLocatorsChecked=109,x=>x.archives[0].archiveSha256='0'.repeat(64)]){
    const changed=structuredClone(witness);edit(changed);
    assert.throws(()=>verifyOriginalReplay(changed,projection),/mismatch/);
  }
});
