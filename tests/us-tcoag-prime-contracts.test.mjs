import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const raw=readFileSync(new URL('../lanes/j-i-us-tcoag-prime-contracts/original-receipt-narrow.json',import.meta.url),'utf8');
const data=JSON.parse(raw);
test('Four Tcoag US historical prime contracts retain separate recipient-parent context',()=>{
  assert.equal(data.exactRecipient,'TCOAG US INC');
  assert.equal(data.recipientUei,'D1ENY45MMEK8');
  assert.equal(new Set(data.awards.map(row=>row.id)).size,4);
  assert.equal(data.awards.reduce((n,row)=>n+row.actions,0),18);
  assert.equal(data.awards.reduce((n,row)=>n+row.commitmentCents,0),19654295);
  assert.deepEqual(data.awards.filter(row=>row.recipientParentUeiField==='ND7MY2A4ZUE9').map(row=>row.id),['W91YU010P0723']);
  assert.equal(data.awards.filter(row=>row.recipientParentUeiField==='MEHGB3JB5RV6').length,3);
  for(const row of data.awards){
    assert.equal(row.outlayReported,false);
    assert.match(row.source,new RegExp('^https://www\\.usaspending\\.gov/award/CONT_AWD_'+row.id+'_[A-Z0-9_-]+/$'));
    assert.match(row.signed,/^201[012]-\d\d-\d\d$/);
    for(const pin of [row.awardEvidence,row.transactionEvidence]){
      assert.ok(pin.bytes>0); assert.match(pin.sha256,/^[a-f0-9]{64}$/);
    }
  }
  assert.doesNotMatch(raw,/phone|address|e-mail|serial|deviceIdentifier/i);
});
