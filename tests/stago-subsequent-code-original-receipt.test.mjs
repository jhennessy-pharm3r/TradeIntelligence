import {test} from 'node:test';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
import original from '../docs/audits/stago-direct-application-original-receipt-2026-12-04.json' with {type:'json'};
import pin from '../docs/audits/stago-subsequent-code-original-receipt-pin-2026-12-04.json' with {type:'json'};
import directory from '../src/stago-listing-directory.runtime.json' with {type:'json'};
const raw=readFileSync(new URL('../docs/audits/stago-subsequent-code-original-receipt-2026-12-04.json',import.meta.url));
const source=JSON.parse(raw);
test('exact FDA subsequent-code receipt preserves its complete source denominator',()=>{
 assert.equal(raw.length,pin.receiptBytes);assert.equal(createHash('sha256').update(raw).digest('hex'),pin.receiptSha256);
 assert.equal(createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex'),pin.receiptGitBlob);
 assert.equal(source.priorReceiptSha256,'74fb3cc88cfe5b73bd26d0ee1580e094e43be3d763bf61f0b4b3d72bf00d3766');
 const target=original.rows.filter(r=>r.directoryReferences.some(l=>l.productCode!==r.decision.productCode));
 assert.deepEqual(source.rows.map(r=>r.application),target.map(r=>r.application));
 let verified=0,held=0;const keys=new Set();
 for(const r of source.rows){
   const prior=target.find(x=>x.application===r.application);
   const expected=prior.directoryReferences.filter(l=>l.productCode!==prior.decision.productCode);
   assert.deepEqual(r.references.map(x=>x.listingId),expected.map(x=>x.id));
   if(r.status==='original-fields-matched'){
      assert.equal(r.application,'K253658');assert.equal(r.fields.application,r.application);
      assert.equal(r.fields.primaryCode,prior.decision.productCode);assert.equal(r.fields.decisionDate,prior.decision.decisionDate);
      assert.deepEqual(r.fields.subsequentCodes,['DAP','GGW','GJS','KFF','KQJ']);
      assert.equal(r.sourceSha256,'6bd07f8c53ebc46059442221d111d296106232c050bc1c85774cdfc1dfbb1608');
      assert(r.fields.locators.subsequentCodesLine>0);
   }else{assert.equal(r.httpStatus,400);assert(!r.fields);}
   for(const l of r.references){
     const hit=directory.rows.find(d=>d.id===l.listingId);
     assert(hit);assert.equal(hit.application,r.application);assert.equal(hit.fei,l.reportedFEI);assert.equal(hit.code,l.reportedCode);
     assert(!keys.has(l.listingId));keys.add(l.listingId);
     if(r.status==='original-fields-matched'){
       assert(r.fields.subsequentCodes.includes(l.reportedCode));assert.notEqual(l.reportedCode,r.fields.primaryCode);assert.equal(l.status,'source-declared-subsequent-code');verified++;
     }else{assert.equal(l.status,'unresolved-source-not-verified');held++;}
   }
 }
 assert.equal(keys.size,30);assert.equal(verified,10);assert.equal(held,20);
 assert.deepEqual(source.summary,{detailTargets:3,originalFieldsMatched:1,otherCodeReferences:30,subsequentCodeReferences:10,unresolvedReferences:20,runtimeAdmissions:0});
});
