import test from 'node:test';
import assert from 'node:assert/strict';
import {historicalReagentInvestigation,historicalInvestigationCsv} from '../src/material-assessment/historical-reagent-investigation.ts';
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

const readCsv=text=>{
  assert.ok(text.startsWith('\ufeff'));
  const lines=text.slice(1).trimEnd().split('\r\n').map(line=>Array.from(line.matchAll(/"((?:""|[^"])*)"(?:,|$)/g),m=>m[1].replaceAll('""','"')));
  const [header,...rows]=lines;
  assert.equal(new Set(header).size,header.length);
  return rows.map(row=>{
    assert.equal(row.length,header.length);
    return Object.fromEntries(header.map((key,i)=>[key,row[i]]));
  });
};
test('CSV reconciles independent source rows and preserves historical provenance, nulls and role',()=>{
  const id='anti-xa-ufh',filter={...blankReagentFilter,role:'analyte',extra:'PRIVATE_SENTINEL'};
  const result=historicalReagentInvestigation(filter,id,'US','human');
  const csv=historicalInvestigationCsv(filter,id,'US','human');
  const rows=readCsv(csv);
  assert.ok(!csv.includes('PRIVATE_SENTINEL'));
  assert.equal(rows.length,result.source_context_count);
  for(const [i,r] of rows.entries()){
    const source=result.source_context[i];
    assert.equal(r.evidence_id,id);
    assert.equal(r.historical_association_role,'analyte');
    assert.equal(r.historical_exact_ref,'');
    assert.equal(r.historical_cas,'');
    assert.equal(r.historical_source_sha256,result.historical_evidence.source_sha256);
    assert.equal(r.historical_source_url,result.historical_evidence.source_url);
    assert.equal(r.context_source_id,source.id);
    assert.equal(r.context_receipt_url,source.receipt_url);
    assert.equal(r.context_rights,source.rights);
    assert.equal(r.context_effective_from,'');
    assert.equal(r.regulatory_assessment,'not-assessed');
    assert.equal(r.selection_basis,'analyst-selected independently of historical evidence');
  }
  assert.equal(historicalInvestigationCsv({...filter,role:'component'},id,'US','human'),null);
  assert.equal(historicalInvestigationCsv(filter,id,'ZZ','human'),null);
  assert.equal(historicalInvestigationCsv(filter,id,'US','unknown'),null);
});
test('CSV retains an explicit zero-coverage investigation without inventing a source row',()=>{
  const [row,...rest]=readCsv(historicalInvestigationCsv(blankReagentFilter,'multi-hep-plasma','CA','human'));
  assert.deepEqual(rest,[]);
  assert.equal(row.source_context_count,'0');
  assert.equal(row.row_grain,'coverage gap only; no source record');
  assert.equal(row.source_context_status,'no-reviewed-source-slice-in-selected-context');
  assert.equal(row.context_source_id,'');
  assert.equal(row.context_receipt_url,'');
  assert.equal(row.regulatory_assessment,'not-assessed');
  assert.match(row.missing_applicability_inputs,/Current exact marketed variant/);
});
