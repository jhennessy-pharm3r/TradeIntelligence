import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {brazilEquipmentMode,brazilEquipmentEvidence,brazilSourcePin} from '../src/brazil-anvisa-equipment.ts';
import {canadaEquipmentMode} from '../src/canada-mdall-equipment.ts';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const source=load('../lanes/d-j-br-anvisa/receipt.json');
const runtime=load('../lanes/d-j-i-brazil-reader/runtime.json');
const release=load('../public/data/release.json');
const route={page:'products',jurisdiction:'BR',q:'',record:''};

test('Anvisa runtime is the reviewed safe row fields and exact minimal audit metadata',()=>{
  const p=source.projection;
  assert.deepEqual(runtime,{
    publisher:source.publisher,attribution:source.dataReuse.attribution,policyUrl:source.dataReuse.policyUrl,
    sourceDescriptionUrl:source.sourceDescriptionUrl,
    csvRetrievedUtc:source.sources['TA_PRODUTO_SAUDE_SITE.csv'].capturedAtUtc,
    sourcePins:Object.fromEntries(Object.entries(source.sources).map(([k,{url,sha256}])=>[k,{url,sha256}])),
    refresh:p.snapshotRefreshField,
    scope:{parsedRows:p.fileCoverage.structurallyParsedRows,quarantinedLines:p.fileCoverage.quarantinedPhysicalLines.map(x=>x.physicalLineIncludingHeader)},
    registrationRows:p.registrationSourceRows,controls:p.commercialLabelControls,
  });
  for(const row of runtime.registrationRows){
    assert.deepEqual(Object.keys(row),[
      'registrationNumberAsShown','physicalLineIncludingHeader','commercialLabelAsShown','technicalLabelAsShown',
      'registrationHolderAsShown','legalManufacturerAsShown','legalManufacturerCountryAsShown',
      'registrationPublicationDateAsShown','registrationPublicationDate',
    ]);
    assert.ok(!release.claims.some(claim=>claim.originalId===row.registrationNumberAsShown));
  }
  for(const [key,pin] of Object.entries(runtime.sourcePins)){
    assert.deepEqual(brazilSourcePin(key),pin);
    assert.ok(!release.sources.some(entry=>entry.url===pin.url));
  }
});

test('only the exact Brazil supporting route exposes rows; shared text cannot make cross-market joins',()=>{
  assert.equal(brazilEquipmentMode({...route,jurisdiction:''}),'entry');
  assert.equal(canadaEquipmentMode({...route,jurisdiction:''}),'entry');
  assert.equal(brazilEquipmentEvidence({...route,jurisdiction:''}),undefined);
  assert.equal(canadaEquipmentMode(route),'none');
  for(const wrong of [{jurisdiction:'CA'},{jurisdiction:'US'},{page:'evidence'},{page:'partners'},{page:'organization'},{page:'trade'},{record:'anvisa-equipment-81457600063'}]){
    assert.equal(brazilEquipmentMode({...route,...wrong}),'none');
    assert.equal(brazilEquipmentEvidence({...route,...wrong}),undefined);
  }
  const select=q=>brazilEquipmentEvidence({...route,q});
  const registrations=q=>select(q).rows.map(row=>row.registrationNumberAsShown);
  assert.deepEqual(registrations(''),['80102511327','81457600063','81457600070','81457600004','81457600005','81457600006','81457600059']);
  assert.deepEqual(registrations('STA Compact Max'),['80102511327','81457600070']);
  assert.deepEqual(registrations(' 81457600070 '),['81457600070']);
  assert.deepEqual(registrations('vr medical'),['80102511327']);
  assert.deepEqual(registrations('2025-01-27'),['81457600063']);
  assert.deepEqual(select('sta compact max 3').controls.map(x=>x.literal),['STA COMPACT MAX 3']);
  assert.deepEqual(select('  STA R MAX 3  ').controls.map(x=>x.literal),['STA R MAX 3']);
  for(const query of ['max 3','812253','69138','K212183','ELI-00160','49562','11/30/2026']){
    assert.deepEqual(registrations(query),[]);
    assert.deepEqual(select(query).controls,[]);
  }
});

test('four Tcoag records have independent exact locators and a distinct capture; neither cohort is canonical',()=>{
  const view=brazilEquipmentEvidence({...route,q:'TCOAG IRELAND'});
  assert.equal(view.rows.length,4);
  assert.deepEqual(view.rows.map(row=>[row.registrationNumberAsShown,row.physicalLineIncludingHeader]),[
    ['81457600004',67451],['81457600005',67452],['81457600006',67453],['81457600059',114096],
  ]);
  for(const row of view.rows){
    assert.equal(row.csvCaptureDate,'2026-12-08');
    assert.equal(row.snapshot,'tcoag');
    assert(!release.claims.some(claim=>claim.originalId===row.registrationNumberAsShown));
  }
  assert.equal(view.tcoagSnapshot.scope.canonicalClaimsAdded,0);
  assert.equal(brazilEquipmentEvidence({...route,q:'80102511327'}).rows[0].csvCaptureDate,'2026-12-02');
});
