import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {canadaEquipmentMode,canadaEquipmentEvidence,canadaSourcePin} from '../src/canada-mdall-equipment.ts';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const source=load('../lanes/d-j-ca-mdall/receipt.json');
const runtime=load('../lanes/d-j-i-canada-reader/runtime.json');
const release=load('../public/data/release.json');
const route={page:'products',jurisdiction:'CA',q:'',record:''};

test('runtime is only reviewed Canada equipment tuples, label rows and required provenance',()=>{
  assert.deepEqual(Object.keys(runtime),['retrievedOn','publisher','attribution','licenceUrl','company','equipment','controls','sourcePins']);
  for(const k of ['retrievedOn','publisher','attribution','licenceUrl'])assert.equal(runtime[k],source[k]);
  const p=source.projection;
  assert.deepEqual(runtime.company,p.company);
  assert.deepEqual(Object.keys(runtime.company),['company_id','company_name']);
  assert.deepEqual(runtime.equipment,p.equipment.map(e=>({...e,licence:p.licences.find(l=>l.original_licence_no===e.device.original_licence_no)})));
  assert.deepEqual(runtime.controls,p.emptyQueryControls);
  assert.deepEqual(runtime.sourcePins,Object.fromEntries(Object.entries(source.sources).map(([k,s])=>[k,{url:s.url,sha256:s.sha256}])));
  for(const [k,pin] of Object.entries(runtime.sourcePins)){
    assert.deepEqual(canadaSourcePin(k),pin);
    assert.ok(!release.sources.some(s=>s.url===pin.url));
  }
  assert.equal(canadaSourcePin('__proto__'),undefined);
  assert.equal(runtime.equipment.flatMap(e=>e.identifiers).length,9);
  assert.deepEqual(canadaEquipmentEvidence(route).equipment.map(e=>e.device.original_licence_no),[14320,14329,69138,97027]);
});

test('application scope and search do not conflate Canadian records or admit broad zero results',()=>{
  assert.equal(canadaEquipmentMode({...route,jurisdiction:''}),'entry');
  assert.equal(canadaEquipmentEvidence({...route,jurisdiction:''}),undefined);
  for(const wrong of [{jurisdiction:'US'},{page:'evidence'},{page:'partners'},{page:'organization'},{record:'mdall-97027-812253'}]){
    assert.equal(canadaEquipmentMode({...route,...wrong}),'none');
    assert.equal(canadaEquipmentEvidence({...route,...wrong}),undefined);
  }
  const select=q=>canadaEquipmentEvidence({...route,q});
  const licences=q=>select(q).equipment.map(e=>e.device.original_licence_no);
  assert.deepEqual(licences('812253'),[69138,97027]);
  assert.deepEqual(licences('58989'),[14320,14329]);
  assert.deepEqual(licences('59023'),[14329]);
  assert.deepEqual(licences('STA R MAX 3'),[]);
  assert.deepEqual(select('STA R MAX 3').controls.map(c=>c.query),['STA R MAX 3']);
  assert.deepEqual(select('  STA Compact Max 3 ').controls.map(c=>c.query),['STA Compact Max 3']);
  for(const q of ['K212183','2026-11-29','Max 3','ELI-00160','63262']){
    assert.deepEqual(licences(q),[]);
    assert.deepEqual(select(q).controls,[]);
  }
});
