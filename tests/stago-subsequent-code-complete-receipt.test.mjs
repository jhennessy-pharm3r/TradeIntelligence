import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import prior from '../docs/audits/stago-direct-application-original-receipt-2026-12-04.json' with {type:'json'};
import originalPin from '../docs/audits/stago-direct-application-original-receipt-pin-2026-12-04.json' with {type:'json'};
import previous from '../docs/audits/stago-subsequent-code-original-receipt-2026-12-04.json' with {type:'json'};
import pin from '../docs/audits/stago-subsequent-code-complete-receipt-pin-2026-12-04.json' with {type:'json'};
import directory from '../src/stago-listing-directory.runtime.json' with {type:'json'};
const raw=readFileSync(new URL('../docs/audits/stago-subsequent-code-complete-receipt-2026-12-04.json',import.meta.url));
const receipt=JSON.parse(raw);
test('complete subsequent-code replay preserves exact artifact, prior history and all original-grain matches',()=>{
 assert.equal(raw.length,pin.receiptBytes);
 assert.equal(createHash('sha256').update(raw).digest('hex'),pin.receiptSha256);
 assert.equal(createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex'),pin.receiptGitBlob);
 assert.equal(receipt.priorReceiptSha256,originalPin.receiptSha256);
 const expected=prior.rows.filter(r=>r.directoryReferences.some(l=>l.productCode!==r.decision.productCode));
 assert.deepEqual(receipt.rows.map(r=>r.application),expected.map(r=>r.application));
 assert.equal(previous.summary.unresolvedReferences,20);
 const seen=new Set();
 for(const row of receipt.rows){
  const decision=expected.find(r=>r.application===row.application);
  assert.equal(row.status,'original-fields-matched');
  assert.equal(row.fields.application,row.application);
  assert.equal(row.fields.primaryCode,decision.decision.productCode);
  assert.equal(row.fields.decisionDate,decision.decision.decisionDate);
  assert.equal(row.sourceUrl,'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID='+row.application);
  assert.match(row.sourceSha256,/^[0-9a-f]{64}$/);
  assert(row.sourceBytes>0);
  assert(row.fields.subsequentFieldPresent);
  assert(row.fields.locators.subsequentCodesLine>0);
  assert.deepEqual(row.references.map(x=>x.listingId),decision.directoryReferences.filter(x=>x.productCode!==decision.decision.productCode).map(x=>x.id));
  for(const ref of row.references){
   const hit=directory.rows.find(l=>l.id===ref.listingId);
   assert(hit);assert.equal(hit.application,row.application);assert.equal(hit.code,ref.reportedCode);assert.equal(hit.fei,ref.reportedFEI);
   assert.notEqual(hit.code,row.fields.primaryCode);assert(row.fields.subsequentCodes.includes(hit.code));
   assert.equal(ref.status,'source-declared-subsequent-code');
   assert(!seen.has(ref.listingId));seen.add(ref.listingId);
  }
 }
 assert.equal(seen.size,30);
 assert.deepEqual(receipt.summary,{detailTargets:3,originalFieldsMatched:3,otherCodeReferences:30,subsequentCodeReferences:30,unresolvedReferences:0,runtimeAdmissions:0});
});
