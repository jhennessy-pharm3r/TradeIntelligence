import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const raw=readFileSync(new URL('../lanes/j-i-us-hemosonics-prime-contracts/original-receipt-narrow.json',import.meta.url),'utf8');
const r=JSON.parse(raw);
test('HemoSonics exact awards retain eight originals, three holds and one existing VA case',()=>{
  assert.equal(r.recipientUei,'PFFKCTPB2NX2');
  assert.equal(r.indexMatches,11);
  assert.equal(r.awards.length,8);
  assert.equal(r.held.length,3);
  assert.equal(new Set([...r.awards,...r.held].map(a=>a.id)).size,11);
  assert.deepEqual(r.awards.filter(a=>a.alreadyPublished).map(a=>a.id),['36C26126P0353']);
  assert.equal(r.awards.reduce((n,a)=>n+a.actions,0),14);
  assert.deepEqual(r.awards.filter(a=>a.recipientParentUeiField!==r.recipientUei).map(a=>a.id),['36C26222P2100']);
  assert.deepEqual(r.awards.find(a=>a.id==='FA441720P0028').printedInstrumentWording,['QUANTR Q PLUS']);
  assert.deepEqual(r.awards.find(a=>a.id==='FA486120P0122').printedInstrumentWording,['QUANTRA QPLUS']);
  for(const a of r.awards){
    assert.equal(a.outlayReported,false);
    assert.match(a.source,new RegExp('^https://www\\.usaspending\\.gov/award/CONT_AWD_'+a.id+'_[A-Z0-9_-]+/$'));
    assert.ok(a.actions>0); assert.ok(a.commitmentCents>0);
    for(const pin of [a.awardEvidence,a.transactionEvidence]){assert.ok(pin.bytes>0);assert.match(pin.sha256,/^[a-f0-9]{64}$/);}
  }
  assert.doesNotMatch(raw,/phone|e-mail|serial|address|deviceIdentifier/i);
});
