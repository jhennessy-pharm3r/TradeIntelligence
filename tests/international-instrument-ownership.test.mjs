import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {buildRuntimeInventory} from '../scripts/runtime-input-inventory.mjs';
import {reportPath,replayInternationalInstrumentOwnership,validateInternationalInstrumentOwnership,
  verifyInternationalInstrumentBindings} from '../scripts/validate-international-instrument-ownership.mjs';

const saved=JSON.parse(readFileSync(new URL('../'+reportPath,import.meta.url)));
const graph=buildRuntimeInventory();
const replay=replayInternationalInstrumentOwnership();

test('reviewed Italy, Canada and Taiwan primary-reader ownership is deterministic and preserves exact paths',()=>{
  assert.deepEqual(saved,replay);
  assert.deepEqual(validateInternationalInstrumentOwnership(saved),[
    ['IT',{instrumentKeys:10}],
    ['CA',{pairs:12,parentLicences:9,distinctDeviceIds:11,firstReceiptCompanions:4,secondReceiptCompanions:8}],
    ['TW',{licenceIds:6,sourceRowLocators:12}],
  ]);
  assert.equal(new Set(saved.inputs.map(p=>p.path)).size,9);
  assert(saved.inputs.every(p=>/^[0-9a-f]{64}$/.test(p.sha256)));
});

test('source-only receipts cannot enter runtime and another consumer cannot take ownership silently',()=>{
  const raw=structuredClone(graph);
  const receipt=raw.inputs.find(p=>p.path==='lanes/d-j-it-rdm-instruments/receipt.json');
  receipt.directConsumers=['src/product-register-coverage.ts'];
  receipt.reachableFromMain=true;
  assert.throws(()=>verifyInternationalInstrumentBindings(raw),/Unexpected direct consumers for .*receipt\.json/);
  const secondOwner=structuredClone(graph);
  secondOwner.inputs.find(p=>p.path==='lanes/d-j-tfda-instruments/runtime.json').directConsumers.push('src/main.tsx');
  assert.throws(()=>verifyInternationalInstrumentBindings(secondOwner),/Unexpected direct consumers for .*runtime\.json/);
});

test('detached Italy renderer cannot pass merely because its dataset is in the app graph',()=>{
  const detached=structuredClone(graph);
  const products=detached.modules.find(m=>m.path==='src/ProductRegisterCoverage.tsx');
  products.imports=products.imports.filter(i=>i.target!=='src/AdministrativeInstrumentRegister.tsx');
  assert.throws(()=>verifyInternationalInstrumentBindings(detached),/ProductRegisterCoverage\.tsx no longer imports/);
});

test('source pin tampering, canonical companion promotion and standalone ID collapse fail the audit',()=>{
  for(const change of [
    report=>{report.inputs[0].sha256='0'.repeat(64);},
    report=>{report.cohorts[1].rows.find(r=>r.id==='69138/812253').id='812253';},
    report=>{report.cohorts[2].rows[0].existingCanonicalClaimId='made-up-claim';},
  ]){
    const changed=structuredClone(saved);
    change(changed);
    assert.throws(()=>validateInternationalInstrumentOwnership(changed),/ownership changed/);
  }
});

test('ownership manifest keeps supporting table exports separate from the existing canonical export owners',()=>{
  assert.deepEqual(replay.cohorts.map(({jurisdiction,exportScopes})=>[jurisdiction,exportScopes]),[
    ['IT',{productAnalytics:'supporting',canonicalEvidence:'excluded'}],
    ['CA',{productAnalytics:'canonical',canonicalEvidence:'same admitted pairs once'}],
    ['TW',{productAnalytics:'supporting',canonicalEvidence:'excluded'}],
  ]);
  assert(replay.cohorts[1].rows.every(row=>typeof row.existingCanonicalClaimId==='string'));
  assert([replay.cohorts[0],replay.cohorts[2]].every(c=>c.rows.every(row=>!Object.hasOwn(row,'existingCanonicalClaimId'))));
});
