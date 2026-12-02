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
    const promoted=release.sources.filter(s=>s.url===pin.url);
    if(['dn-sta-compact-max.json','dn-sta-r-max.json'].includes(k))assert.equal(promoted[0]?.sha256,pin.sha256);
    else assert.equal(promoted.length,0);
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

test('new instrument projection contains only exact runtime fields and referenced audit pins',()=>{
  const proof=load('../lanes/d-j-ca-mdall-other-equipment/receipt.json');
  const additional=load('../lanes/d-j-i-canada-instruments-reader/runtime.json');
  const refs=new Set();
  const loc=v=>{refs.add(v.sourceKey);return v;};
  const companies=proof.companies.map(loc);
  const equipment=proof.equipment.map(({device,licence,filedCompanyId,discovery,deviceSource,licenceSource})=>({
    device,licence,filedCompanyId,discovery:loc(discovery),deviceSource:loc(deviceSource),licenceSource:loc(licenceSource)
  }));
  const sourcePins=Object.fromEntries([...refs].sort().map(k=>[k,{url:proof.sourcePins[k].url,sha256:proof.sourcePins[k].sha256}]));
  assert.deepEqual(additional,{capturedOn:proof.captureDateUtc,companies,equipment,sourcePins});
  assert.equal(Object.keys(sourcePins).length,23);
  const reader=canadaEquipmentEvidence(route);
  const all=[...reader.equipment,...reader.additionalEquipment];
  assert.equal(reader.reviewedSupportingTuples,12);
  assert.equal(reader.displayedTotal,12);
  assert.equal(new Set(all.map(({device:d})=>d.original_licence_no+'/'+d.device_id)).size,12);
  assert.equal(new Set(all.map(({device:d})=>d.original_licence_no)).size,9);
  assert.equal(reader.additionalEquipment.filter(r=>r.device.end_date===null).length,1);
});

test('cross-cohort filtering preserves overlap by parent and display does not invent old ID rows',()=>{
  const q=text=>canadaEquipmentEvidence({...route,q:text});
  assert.equal(q('14320').displayedTotal,2);
  assert.equal(q('14320/546856').displayedTotal,1);
  assert.equal(q('14320/546856').equipment.length,0);
  assert.equal(q('97027/812253').equipment.length,1);
  assert.equal(q('4320/546856').displayedTotal,0);
  assert.equal(q('STA SATELLITE - ANALYZER').additionalEquipment.length,2);
  assert.equal(q('131868').equipment.length,0);
  assert.deepEqual(q('131868').additionalEquipment.map(e=>e.licence.original_licence_no),[63771,82155]);
  for(const unrelated of ['cuvette','start max','ST GENESIA','240325','240324/63771','0013']){
    assert.equal(q(unrelated).displayedTotal,0);
    assert.equal(q(unrelated).controls.length,0);
  }
  assert.equal(q('STA Compact Max 3').displayedTotal,0);
  assert.equal(q('STA Compact Max 3').controls.length,1);
});
