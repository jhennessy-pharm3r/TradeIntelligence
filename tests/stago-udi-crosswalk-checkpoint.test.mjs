import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregate } from '../scripts/reconcile-stago-udi-crosswalk-checkpoint.mjs';

function fixture(){
 const ids=Array.from({length:162},(_,i)=>({di:'D'+i,key:'P'+i,publicationStatus:'held'}));
 const prior={rows:ids.map((r,i)=>({...r,nlmStatus:i<133?'dual-selector-exact-pair-matched':'unavailable',nlm:{di:r.di,key:r.key,packageIdentifiers:[]}}))};
 const supplement={rows:ids.map((r,i)=>({...r,openFdaStatus:'exact-pair-matched',openFda:{di:r.di,key:r.key,model:i===0?'001':null,ref:i===1?'001':null,codes:['ABC'],submissions:i<3?[{number:i===2?'K130':'K0',supplement:'000'}]:[]},nlmStatus:i>=133&&i<137?'dual-selector-exact-pair-matched':'not-attempted',nlm:{di:r.di,key:r.key,packageIdentifiers:i===133?[{type:'Unit of Use'},{type:'Package'}]:[]},fdaNlmComparison:i<137?{differences:i===0?['date']:[]}:undefined}))};
 const index={direct_510k:Array.from({length:35},(_,i)=>({k_number:'K'+i,product_code:'ABC'}))};
 const gap={rows:Array.from({length:96},(_,i)=>({application:'K'+(i+35),decision:{productCode:'ABC'}}))};
 const admitted={rows:gap.rows.slice(0,93).map(r=>({application:r.application}))};
 const directory={rows:[{id:'registration-index-0301',application:'K0',code:'ABC'},{id:'registration-index-0369',application:'K0',code:'ABC'},{id:'ok',application:'K0',code:'ABC'},{id:'wrong',application:'K0',code:'XYZ'}]};
 return {prior,supplement,index,gap,admitted,directory,current:{products:[{reference_number:'001'}]},history:{records:[{reference_number:'001'},{reference_number:'001'}]}};
}
test('separate keys, reverse counts, held listing exclusion, literal model and REF, package grain',()=>{
 const a=aggregate(fixture());
 assert.equal(a.identity.nlmDual,137);
 assert.equal(a.identity.fieldDisagreement,1);
 assert.equal(a.submission.distinctUdiSubmissionSupplementEdges,3);
 assert.equal(a.submission.decisionDispositions.admittedCodeMatch,2);
 assert.equal(a.submission.decisionDispositions.heldCodeMatch,1);
 assert.equal(a.submission.distinctAdmittedCodeMatchedApplicationKeys,1);
 assert.equal(a.listing.distinctNonHeldListingRows,1);
 assert.equal(a.listing.distinctUdiListingPairs,2);
 assert.deepEqual(a.catalogue.modelHistory,{distinctUdi:1,distinctRefStrings:1,sourceObservations:2});
 assert.deepEqual(a.catalogue.refCurrent,{distinctUdi:1,distinctRefStrings:1,sourceObservations:1});
 assert.deepEqual(a.nonprimaryIdentifierObservations,{unitOfUse:1,package:1,other:0});
 assert.equal(a.admission.newRuntimeRows,0);
});
test('fail closed on changed identity, publication, decision and cohort',()=>{
 for(const corrupt of [x=>x.supplement.rows[0].openFda.key='wrong',x=>x.supplement.rows[0].publicationStatus='published',x=>x.gap.rows.pop(),x=>x.supplement.rows.pop()]){
  const x=fixture();corrupt(x);assert.throws(()=>aggregate(x));
 }
});
