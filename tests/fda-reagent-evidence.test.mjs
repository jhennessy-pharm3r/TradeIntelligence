import assert from 'node:assert/strict';
import test from 'node:test';
import receipt from '../lanes/e-fda-reagent-family-witnesses/receipt.json' with {type:'json'};
import {projectReagentEvidence,reagentRows,filterReagentEvidence,blankReagentFilter,reagentExport} from '../src/material-assessment/fda-reagent-evidence.ts';

test('three exact historical FDA cohorts preserve separate component, subset, analyte and sample roles',()=>{
  assert.equal(reagentRows.length,17);
  assert.equal(new Set(reagentRows.map(r=>r.id)).size,17);
  assert.equal(new Set(reagentRows.map(r=>r.product_family)).size,6);
  assert.equal(new Set(reagentRows.map(r=>r.material_id)).size,10);
  assert.deepEqual(['component','component-subset','analyte','test-sample'].map(role=>reagentRows.filter(r=>r.association_role===role).length),[12,2,2,1]);
  const sample=reagentRows.find(r=>r.id==='neoptimal-sample');
  assert.equal(sample.association_role,'test-sample');
  assert.equal(sample.source_locator,'PDF page 2 · III.B Indication(s) for Use');
  assert.match(sample.limit,/not a reagent ingredient/);
  assert.deepEqual(reagentRows.filter(r=>r.decision_id==='K061805').map(r=>r.product_family),Array(4).fill('STA Staclot dRVV Screen and Confirm (combined historical description)'));
  assert.ok(reagentRows.filter(r=>r.decision_id==='K061805').every(r=>r.limit.includes('describes Screen and Confirm together')));
  assert.deepEqual(reagentRows.filter(r=>r.product_family==='STA Liquid Anti-Xa'&&r.material_id==='ufh').map(r=>r.association_role),['analyte']);
  assert.deepEqual(reagentRows.filter(r=>r.product_family==='STA Multi Hep Calibrator'&&r.material_id==='ufh').map(r=>r.association_role),['component-subset']);
  assert.ok(reagentRows.every(r=>r.independent_original_replay===true&&r.source_anchor_check==='passed'&&r.source_acquisition_run.endsWith('/47175708161')&&r.exact_ref===null&&r.udi_di===null&&r.cas===null&&r.unii===null&&r.source_country===null&&r.effective_from===null&&r.effective_through===null&&r.regulatory_assessment==='not-assessed'));
  for(const source of receipt.sources){
    const rows=reagentRows.filter(r=>r.decision_id===source.decision);
    assert.ok(rows.length>0);
    assert.ok(rows.every(r=>r.source_sha256===source.originalSha256&&r.source_original_bytes===source.originalBytes&&r.decision_date===source.decisionDate&&r.source_url.startsWith(source.reviewUrl+'#page=')));
  }
  assert.ok(!reagentRows.some(r=>['K142132','K260214'].includes(r.decision_id)));
});
test('exact policy rejects false promotions, changed provenance and arbitrary rows',()=>{
  const change=edit=>{const v=structuredClone(receipt);edit(v);assert.deepEqual(projectReagentEvidence(v),[]);};
  change(v=>v.sources[0].independentReplay=false);
  change(v=>v.sources[1].originalSha256='a'.repeat(64));
  change(v=>v.sources[2].originalBytes=1);
  change(v=>v.sources[1].reviewUrl='https://example.test/private');
  change(v=>v.observations.at(-1).role='component');
  change(v=>v.observations[0].page=1);
  change(v=>v.observations[0].product='Unverified private product');
  change(v=>v.observations.push(v.observations[0]));
  change(v=>v.observations.pop());
});
test('local exact filters and allowlisted exports reconcile without promotion',()=>{
  const selected=filterReagentEvidence(reagentRows,{...blankReagentFilter,material:'ufh',role:'analyte'});
  assert.equal(selected.length,1);
  assert.equal(JSON.parse(reagentExport(selected,'json')).rows[0].association_role,'analyte');
  const sample=filterReagentEvidence(reagentRows,{...blankReagentFilter,role:'test-sample'});
  assert.equal(sample.length,1);
  assert.ok(reagentExport(sample,'csv').includes('"test-sample"'));
  assert.equal(JSON.parse(reagentExport([{...sample[0],association_role:'component'}],'json')).row_count,0);
  assert.equal(filterReagentEvidence(reagentRows,{...blankReagentFilter,material:'not-known'}).length,0);
});
