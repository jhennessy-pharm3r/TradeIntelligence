import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {administrativeRegisterView} from '../src/administrative-instrument-register.ts';

const load=file=>JSON.parse(readFileSync(new URL('../lanes/d-j-it-rdm-instruments/'+file,import.meta.url)));
const cohort=load('runtime.json');
const scope=load('receipt.json').scope;
const route={page:'products',q:'',jurisdiction:'IT',record:''};
const rows=q=>administrativeRegisterView(cohort,{...route,q}).rows;

test('Italian reader keeps exact type and number, original reported dates and source locators',()=>{
  assert.equal(cohort.sources[0].sha256,'fd550af1d0743f3fc1e0d53bd2a13bb53a1393f77088fea124aaf3801ccd1d02');
  assert.equal(cohort.sources[1].sha256,'49831d399548b34900f9d56daa6d376cd2965e43d8d0caaa74fbaf6f2c101a40');
  assert.equal(cohort.licenceUrl,'https://www.dati.gov.it/iodl/2.0/');
  assert.equal(rows('').length,scope.ordinaryInstrumentSourceRows);
  assert.equal(rows('').length,10);
  assert.equal(new Set(rows('').map(row=>row.registerKey)).size,10);
  assert.deepEqual(Object.keys(cohort).sort(),[
    'attribution','datasetTitle','datasetUrl','dateLabel','dateNote','identifierLabel','jurisdiction','licenceLabel','licenceUrl',
    'limit','partyLabel','publisher','records','retrievedOn','scopeNote','sourceReportDate','sources','title'
  ]);
  for(const row of rows('')){
    assert.deepEqual(Object.keys(row).sort(),[
      'identifierAsFiled','labelAsFiled','locator','partyAsFiled','registerKey','reportedDate','reportedDateAsFiled','typeAsFiled'
    ]);
    assert.equal(row.registerKey,row.typeAsFiled+'/'+row.identifierAsFiled);
    assert.equal(row.reportedDateAsFiled,row.reportedDate+' 00:00:00');
    assert.equal(row.partyAsFiled,'DIAGNOSTICA STAGO SAS');
    assert.match(row.locator,/logical record [0-9]+ \(header included\); physical line [0-9]+ at record end/);
  }
});

test('generic view does not join same labels or accept wrong type, accessory, or other country records',()=>{
  assert.deepEqual(rows('ST GENESIA').map(r=>r.registerKey),['1/2172798','1/2294393']);
  assert.equal(rows('1/2294393')[0].reportedDate,'2022-09-02');
  for(const q of ['2/2294393','1/2506284','CAP PIERCING','compact max 3'])assert.deepEqual(rows(q),[]);
  for(const patch of [{jurisdiction:'TW'},{page:'evidence'},{record:'other'}])
    assert.deepEqual(administrativeRegisterView(cohort,{...route,...patch}),{mode:'none'});
  assert.deepEqual(administrativeRegisterView(cohort,{...route,jurisdiction:''}),{mode:'entry'});
});


test('Italy UI search opts in to the printed RDM without changing exact-key defaults',()=>{
  const search=q=>administrativeRegisterView(cohort,{...route,q},route.jurisdiction).rows;
  assert.equal(new Set(rows('').map(row=>row.identifierAsFiled)).size,10);
  for(const row of rows('')){
    assert.deepEqual(search(row.identifierAsFiled),rows(row.registerKey));
    assert.deepEqual(rows(row.identifierAsFiled),[],'Bare RDM is not an ownership or detail key');
  }
  for(const q of ['217279','72172798','21727980','2172798x','x2172798','02172798','2/2172798'])
    assert.deepEqual(search(q),[]);
  // Across RDM types, both reviewed rows (if ever present) remain distinct.
  const row=rows('1/2172798')[0], otherType={...row,typeAsFiled:'2',registerKey:'2/2172798'};
  const multiType={...cohort,records:[row,otherType]};
  assert.deepEqual(administrativeRegisterView(multiType,{...route,q:'2172798'},'IT').rows,[row,otherType]);
  assert.deepEqual(administrativeRegisterView(multiType,{...route,q:'2/2172798'}).rows,[otherType]);
  assert.deepEqual(administrativeRegisterView({...multiType,jurisdiction:'BR'},{...route,jurisdiction:'BR',q:'2172798'},'BR').rows,[]);
});
