import assert from 'node:assert/strict';
import test from 'node:test';
import receipt from '../lanes/e-fda-reagent-family-witnesses/receipt.json' with {type:'json'};
import {projectReagentEvidence,reagentRows,filterReagentEvidence,blankReagentFilter,reagentExport} from '../src/material-assessment/fda-reagent-evidence.ts';

test('exact FDA named family observations preserve component, subset and analyte grain',()=>{
  assert.equal(reagentRows.length,9);
  assert.equal(new Set(reagentRows.map(r=>r.product_family)).size,4);
  assert.equal(new Set(reagentRows.map(r=>r.material_id)).size,5);
  assert.equal(reagentRows.filter(r=>r.association_role==='analyte').length,2);
  assert.equal(reagentRows.filter(r=>r.association_role==='component-subset').length,2);
  assert.deepEqual(reagentRows.filter(r=>r.product_family==='STA Liquid Anti-Xa'&&r.material_id==='ufh').map(r=>r.association_role),['analyte']);
  assert.deepEqual(reagentRows.filter(r=>r.product_family==='STA Multi Hep Calibrator'&&r.material_id==='ufh').map(r=>r.association_role),['component-subset']);
  assert.ok(reagentRows.every(r=>r.decision_date==='2011-10-26'&&r.document_date===null&&r.source_sha256==='accf34f0ae74aeee6513f3cbd52435b72262f7092be907098884dffbf1bca44a'&&r.source_original_bytes===139114&&r.source_anchor_check==='passed'&&r.source_acquisition_run==='https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47123440725'&&r.independent_original_replay===false&&r.exact_ref===null&&r.udi_di===null&&r.cas===null&&r.unii===null&&r.source_country===null&&r.effective_from===null&&r.effective_through===null&&r.regulatory_assessment==='not-assessed'));
  assert.ok(reagentRows.every(r=>/^https:\/\/www\.accessdata\.fda\.gov\/cdrh_docs\/reviews\/K111822\.pdf#page=[12]$/.test(r.source_url)));
});
test('source mutation, arbitrary rows, false promotion, and role or locator tampering fail closed',()=>{
  const change=edit=>{const v=structuredClone(receipt);edit(v);assert.deepEqual(projectReagentEvidence(v),[]);};
  change(v=>v.source.independentReplay=true);
  change(v=>v.source.originalSha256='a'.repeat(64));
  change(v=>v.source.originalBytes=1);
  change(v=>v.source.originalAnchorCheck='failed');
  change(v=>v.source.reviewUrl='https://example.test/private');
  change(v=>v.observations[2].role='component');
  change(v=>v.observations[0].page=1);
  change(v=>v.observations[0].product='Unverified private product');
  change(v=>v.observations.push(v.observations[0]));
  change(v=>v.observations.pop());
});
test('local exact filters and allowlisted export reconcile with no unknown promotion',()=>{
  const filtered=filterReagentEvidence(reagentRows,{...blankReagentFilter,material:'ufh'});
  assert.equal(filtered.length,3);
  const selected=filterReagentEvidence(filtered,{...blankReagentFilter,role:'analyte'});
  assert.equal(selected.length,1);
  const payload=JSON.parse(reagentExport(selected,'json'));
  assert.equal(payload.row_count,1);assert.equal(payload.rows[0].association_role,'analyte');
  assert.equal(payload.rows[0].cas,null);assert.equal(payload.rows[0].regulatory_assessment,'not-assessed');
  assert.ok(reagentExport(selected,'csv').includes('"analyte"'));
  assert.equal(JSON.parse(reagentExport([{...selected[0],product_family:'PRIVATE-TEST'}],'json')).row_count,0);
  assert.equal(filterReagentEvidence(reagentRows,{...blankReagentFilter,material:'not-known'}).length,0);
});
