import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {dataset, screen} from './screen.mjs';

const base={
  jurisdiction:'US',establishmentCountry:'US',date:dataset.snapshotDate,
  deviceKind:'ordinary_human_use_medical_device',heldOrOfferedForCommercialSale:true,
  solelyInternalOrInvestigational:false,roleDisclosed:true,oneRoleOnly:true,
  exceptionReview:'no_exception_identified_under_supplied_facts'
};
const importer={...base,role:'initial_importer',roleFacts:{
  foreignManufacturer:true,usOwnerConsigneeOrRecipient:true,furthersMarketingToFinalSeller:true,
  repackagesOrChangesContainerWrapperLabel:false,initiatesOrDevelopsSpecifications:false
}};
const facilitator={...base,role:'import_facilitator_only',roleFacts:{
  foreignManufacturer:true,usedByForeignEstablishmentToFacilitateImport:true,isCarrier:false,
  furthersMarketingToFinalSeller:false,repackagesOrChangesContainerWrapperLabel:false
}};
const wholesale={...base,role:'wholesale_distributor_only',roleFacts:{
  distributesFromOriginalPlaceOfManufacture:true,distributesToFinalSeller:true,actsAsInitialImporter:false,
  manufacturesDevice:false,processesDevice:false,repackagesOrChangesContainerWrapperLabel:false
}};
const relabeler={...base,role:'repackager_or_relabeler',roleFacts:{repackagesOrRelabels:true,forFurtherDistribution:true}};
const assertUnassessed=(input, field)=>{
  const r=screen(input);
  assert.equal(r.status,'not_assessed');
  assert.deepEqual(r.checks,[]);
  assert.ok([...r.missingInputs,...r.outsideModeledConditions].includes(field));
};

test('initial importer has manufacturer information path and names-on-request, not approval',()=>{
  const r=screen(importer);
  assert.equal(r.status,'conditional');
  assert.deepEqual(r.checks.map(c=>c.signal),['potential_requirement','manufacturer_information_path','potential_requirement']);
  assert.equal(r.citations[0].locator,'§ 807.3(g), (x)');
  assert.match(r.caveat,/not FDA approval/);
  for(const key of ['shipmentId','compliant','authorized','registrationNumber'])assert.ok(!(key in r));
});

test('facilitator or wholesale only is not a categorical exemption',()=>{
  for(const x of [facilitator,wholesale]){
    const r=screen(x);
    assert.equal(r.status,'conditional');
    assert.ok(r.checks.every(c=>c.signal==='not_triggered_by_modeled_role_alone'));
    assert.match(r.disclaimer,/does not verify compliance/);
  }
});

test('relabel or repack evaluates its own provisions',()=>{
  const r=screen(relabeler);
  assert.equal(r.status,'conditional');
  assert.ok(r.checks.every(c=>c.signal==='potential_requirement'));
  assert.equal(r.citations[1].locator,'§ 807.20(a), (a)(3)');
});

test('every missing key fails closed instead of defaulting legal inputs',()=>{
  for(const key of [...Object.keys(base),'role']){
    const x={...importer};
    delete x[key];
    assertUnassessed(x,key);
  }
  for(const key of Object.keys(importer.roleFacts)){
    const x={...importer, roleFacts:{...importer.roleFacts,[key]:'unknown'}};
    assertUnassessed(x,'roleFacts.'+key);
  }
});

test('provenance, different market, and day uncertainties do not become affirmative findings',()=>{
  for(const [key,val] of [['jurisdiction','VN'],['establishmentCountry','DE'],['roleDisclosed',false],
                         ['oneRoleOnly',false],['heldOrOfferedForCommercialSale',false],['solelyInternalOrInvestigational',true],
                         ['deviceKind','research_only'],['exceptionReview','possible_exception']]){
    assertUnassessed({...importer,[key]:val},key);
  }
  assertUnassessed({...importer,role:'customs_importer_of_record'},'role_not_modeled');
  assertUnassessed({...importer,date:'2026-11'},'date');
  assertUnassessed({...importer,date:'2026-02-29'},'date');
  for(const date of ['2012-10-01','2026-11-26','2026-11-28','2026-12-01']){
    assertUnassessed({...importer,date},'date_outside_verified_snapshot');
  }
});

test('changed packaging, role overlap, carrier, and contradictory facts are negative controls',()=>{
  assertUnassessed({...importer,roleFacts:{...importer.roleFacts,repackagesOrChangesContainerWrapperLabel:true}},'roleFacts.repackagesOrChangesContainerWrapperLabel');
  assertUnassessed({...importer,roleFacts:{...importer.roleFacts,initiatesOrDevelopsSpecifications:true}},'roleFacts.initiatesOrDevelopsSpecifications');
  assertUnassessed({...facilitator,roleFacts:{...facilitator.roleFacts,isCarrier:true}},'roleFacts.isCarrier');
  assertUnassessed({...importer,roleFacts:{...importer.roleFacts,isCarrier:true}},'unrecognized_role_fact');
  assertUnassessed({...facilitator,roleFacts:{...facilitator.roleFacts,furthersMarketingToFinalSeller:true}},'roleFacts.furthersMarketingToFinalSeller');
  assertUnassessed({...wholesale,roleFacts:{...wholesale.roleFacts,actsAsInitialImporter:true}},'roleFacts.actsAsInitialImporter');
  assertUnassessed({...wholesale,roleFacts:{...wholesale.roleFacts,processesDevice:true}},'roleFacts.processesDevice');
  assertUnassessed({...relabeler,roleFacts:{...relabeler.roleFacts,forFurtherDistribution:false}},'roleFacts.forFurtherDistribution');
});

test('all rule citations resolve to exact public sources with byte digests',()=>{
  const ids=new Set(dataset.source_documents.map(s=>s.id));
  assert.equal(ids.size,5);
  const ruleIds=new Set();
  for(const rule of dataset.regulatory_rules){
    assert.ok(!ruleIds.has(rule.id));ruleIds.add(rule.id);
    assert.ok(rule.citations.some(x=>x.source_id==='f-cfr-807-20'));
    for(const x of rule.citations)assert.ok(ids.has(x.source_id)&&x.locator);
  }
  assert.equal(ruleIds.size,4);
  for(const source of dataset.source_documents){
    assert.ok(['www.ecfr.gov','www.fda.gov','www.govinfo.gov'].includes(new URL(source.url).host));
    assert.match(source.sha256,/^[a-f0-9]{64}$/);
    assert.equal(source.rights,'link-and-factual-summary-only');
  }
});

test('JSON CLI executes the same engine and rejects malformed input',()=>{
  const cli=execFileSync(process.execPath,['lanes/f/screen.mjs'],{input:JSON.stringify(importer),encoding:'utf8'});
  assert.deepEqual(JSON.parse(cli),screen(importer));
  assert.equal(spawnSync(process.execPath,['lanes/f/screen.mjs'],{input:'{not JSON'}).status,2);
  assertUnassessed(null,'role');
});
