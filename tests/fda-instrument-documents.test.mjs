import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {decisionClaim,decisionRows,decisionSource} from '../src/decision-policy.ts';
import {instrumentDocumentFor} from '../src/fda-instrument-documents.ts';

test('seven FDA file audits extend existing exact decision claims; distinct earlier letter remains separate',()=>{
  const exact=decisionRows.map(row=>{
    const claim=decisionClaim(row);
    const route={page:'products',record:claim.id,jurisdiction:'US',q:row.kNumber};
    const got=instrumentDocumentFor(route,claim,decisionSource);
    if(got)assert.equal(got.reference,claim.originalId);
    return [row.kNumber,got];
  });
  assert.equal(exact.filter(([_key,value])=>!!value).length,7);
  assert.equal(exact.find(([key])=>key==='K212183')[1],undefined);
});

test('FDA file audits fail closed on context, true archive key and claim/source fingerprints',()=>{
  const row=decisionRows.find(item=>item.kNumber==='K082248');
  const claim=decisionClaim(row);
  const route={page:'products',record:claim.id,jurisdiction:'US',q:'K082248'};
  assert.ok(instrumentDocumentFor(route,claim,decisionSource));
  for(const patch of [{q:'K253658'},{page:'evidence'},{record:''},{jurisdiction:'CA'}]){
    assert.equal(instrumentDocumentFor({...route,...patch},claim,decisionSource),undefined);
  }
  assert.equal(instrumentDocumentFor(route,{...claim,decisionScope:{...row,recordNumber:999999}},decisionSource),undefined);
  assert.equal(instrumentDocumentFor(route,{...claim,title:'hypothetical product'},decisionSource),undefined);
  assert.equal(instrumentDocumentFor(route,claim,{...decisionSource,sha256:'0'.repeat(64)}),undefined);
});
