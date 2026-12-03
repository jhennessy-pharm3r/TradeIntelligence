import test from 'node:test';
import assert from 'node:assert/strict';
import {historicalReagentInvestigation} from '../src/material-assessment/historical-reagent-investigation.ts';
import {blankReagentFilter,reagentRows} from '../src/material-assessment/fda-reagent-evidence.ts';
import {filterExposureSources} from '../src/regulatory-exposure-overview.ts';
import {regulatorySourceRows} from '../src/regulatory-source-register-data.ts';

test('historical evidence and independently selected regulatory context remain separate exact cohorts',()=>{
  const id='multi-hep-plasma';
  const row=reagentRows.find(r=>r.id===id);
  assert.ok(row);
  const result=historicalReagentInvestigation(blankReagentFilter,id,'US','human');
  assert.deepEqual(result.historical_evidence,row);
  assert.equal(result.historical_evidence.exact_ref,null);
  assert.equal(result.historical_evidence.cas,null);
  assert.equal(result.regulatory_assessment,'not-assessed');
  assert.deepEqual(result.source_context.map(r=>r.id),filterExposureSources(regulatorySourceRows,'US','human','',false).map(r=>r.id));
  assert.ok(result.source_context.every(r=>r.jurisdiction==='US'&&r.effectiveFrom===null&&r.effectiveThrough===null&&/\/blob\/[a-f0-9]{40}\//.test(r.receipt_url)));
  assert.equal(result.selected_research_context.selection_basis,'analyst-selected independently of historical evidence');
  assert.ok(result.applicability_inputs_missing.length>=4);
  const gap=historicalReagentInvestigation(blankReagentFilter,id,'CA','human');
  assert.equal(gap.source_context_count,0);
  assert.equal(gap.source_context_status,'no-reviewed-source-slice-in-selected-context');
  assert.equal(gap.regulatory_assessment,'not-assessed');
});

test('selection rejects unknown identifiers, jurisdictions, families and out-of-scope evidence; preserves analyte role',()=>{
  const id='anti-xa-ufh';
  for(const args of [
    [blankReagentFilter,'PRIVATE_SENTINEL','US','human'],
    [blankReagentFilter,id,'PRIVATE_SENTINEL','human'],
    [blankReagentFilter,id,'US','PRIVATE_SENTINEL'],
    [blankReagentFilter,id,'','human'],
    [{...blankReagentFilter,role:'component'},id,'US','human']
  ])assert.equal(historicalReagentInvestigation(...args),null);
  const result=historicalReagentInvestigation({...blankReagentFilter,role:'analyte',extra:'PRIVATE_SENTINEL'},id,'US','human');
  assert.equal(result.historical_evidence.association_role,'analyte');
  assert.equal(result.regulatory_assessment,'not-assessed');
  assert.ok(!JSON.stringify(result).includes('PRIVATE_SENTINEL'));
});
