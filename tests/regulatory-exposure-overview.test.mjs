import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coverageFamilyMatrix,exposureSummary,filterExposureSources,sourceFamilies,regulatoryFamilies,exposureInvestigationExport,exposureInvestigationCsv,latestReviewedSources,historicalMaterialSummary} from '../src/regulatory-exposure-overview.ts';
import {regulatorySourceRows} from '../src/regulatory-source-register-data.ts';
import {publicMaterialInputs} from '../src/public-material-receipt.ts';
import {reagentRows} from '../src/material-assessment/fda-reagent-evidence.ts';
const release=JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url)));
const receipt=JSON.parse(readFileSync(new URL('../lanes/b-material-ordinary-packaging/receipt.json',import.meta.url)));
test('exposure overview separates actual indexed REF associations from generic published examples',()=>{
  const i=publicMaterialInputs(receipt);
  const s=exposureSummary(release,regulatorySourceRows,i.examples,i.source);
  assert.equal(s.hardware.length,4);assert.equal(s.refs,3);assert.equal(s.knownMaterials.length,5);
  assert.equal(s.applicabilityState,'not-assessed');
  assert.deepEqual(s.historical,historicalMaterialSummary());
  assert.equal(s.originalChecked.length+s.gaps.length,regulatorySourceRows.length);
  assert.equal(s.jurisdictions,new Set(regulatorySourceRows.map(r=>r.jurisdiction)).size);
  assert.ok(s.priority.every(r=>r.priority==='P0'));
});
test('family coverage preserves authority pointer status and unassessed gaps',()=>{
  const m=coverageFamilyMatrix(regulatorySourceRows);
  assert.equal(m.length,12);assert.equal(m.length,regulatoryFamilies.length);
  assert.equal(m.find(r=>r.id==='controlled').counts.referral,1);
  assert.equal(m.find(r=>r.id==='precursors').rows.length,1);
  assert.equal(m.find(r=>r.id==='precursors').counts.index,1);
  assert.equal(m.find(r=>r.id==='human').rows.length,2);
  assert.equal(m.find(r=>r.id==='human').counts.index,2);
  const mhra=regulatorySourceRows.find(r=>r.id==='gb-mhra-alert-index');
  assert.equal(m.find(r=>r.id==='pharma').rows.length,mhra?2:1);
  if(mhra)assert.deepEqual(sourceFamilies(mhra),['devices','pharma']);
  for(const r of m)assert.equal(Object.values(r.counts).reduce((a,b)=>a+b,0),r.rows.length);
  assert.deepEqual(sourceFamilies(regulatorySourceRows.find(r=>r.id==='us-cdc')),[]);
  const ca=filterExposureSources(regulatorySourceRows,'CA','devices','',false);
  assert.ok(ca.length>0&&ca.every(r=>r.jurisdiction==='CA'));
  const held=filterExposureSources(regulatorySourceRows,'US','','gap',true);
  assert.ok(held.length>0&&held.every(r=>r.coverage!=='replayed'&&r.priority==='P0'));
});

test('investigation queue exports exact filtered source slices with immutable receipts, no applicability or untrusted filter extras',()=>{
  const filter={jurisdiction:'US',family:'human',status:'index',priorityOnly:true};
  const result=exposureInvestigationExport(regulatorySourceRows,release.releaseId,{...filter,extra:'PRIVATE_SENTINEL'});
  const expected=filterExposureSources(regulatorySourceRows,'US','human','index',true);
  assert.ok(expected.length>0);
  assert.equal(result.row_count,expected.length);
  assert.deepEqual(result.rows.map(r=>r.id),expected.map(r=>r.id));
  assert.equal(result.regulatory_assessment,'not-assessed');
  assert.equal(result.release_id,release.releaseId);
  assert.ok(result.rows.every(r=>r.families.includes('human')&&r.effectiveFrom===null&&r.effectiveThrough===null&&/\/blob\/[a-f0-9]{40}\//.test(r.receipt_url)));
  assert.ok(!JSON.stringify(result).includes('PRIVATE_SENTINEL'));
  assert.equal(exposureInvestigationExport(regulatorySourceRows,release.releaseId,{...filter,jurisdiction:'CA'}).row_count,0);
  for(const override of [{jurisdiction:'PRIVATE_SENTINEL'},{family:'unknown'},{status:'unknown'},{priorityOnly:'false'}])
    assert.equal(exposureInvestigationExport(regulatorySourceRows,release.releaseId,{...filter,...override}),null);
});

test('spreadsheet investigation export has identical source IDs, filtered scope and immutable receipts; guards cells',()=>{
  const filter={jurisdiction:'US',family:'human',status:'index',priorityOnly:true};
  const result=exposureInvestigationExport(regulatorySourceRows,release.releaseId,filter);
  const csv=exposureInvestigationCsv(regulatorySourceRows,release.releaseId,{...filter,extra:'PRIVATE_SENTINEL'});
  assert.ok(csv.startsWith('\ufeff"release_id","register_version","register_as_of","grain"'));
  assert.ok(csv.includes('"filtered_row_count","regulatory_assessment","limit","id"'));
  // The source register fields contain no CR/LF in the checked cohort.
  assert.equal(csv.trimEnd().split('\r\n').length,result.row_count+1);
  for(const row of result.rows){
    assert.ok(csv.includes('"'+row.id+'"'));
    assert.ok(csv.includes('"'+row.receipt_url+'"'));
  }
  assert.ok(csv.includes('"not-assessed"'));
  assert.ok(!csv.includes('PRIVATE_SENTINEL'));
  const malicious=[{...regulatorySourceRows.find(r=>r.id===result.rows[0].id),title:'\u200b =HYPERLINK("bad")'}];
  assert.ok(exposureInvestigationCsv(malicious,release.releaseId,filter).includes('"\'\u200b =HYPERLINK(""bad"")"'));
  assert.equal(exposureInvestigationCsv(regulatorySourceRows,release.releaseId,{...filter,family:'unknown'}),null);
  assert.equal(exposureInvestigationCsv(regulatorySourceRows,release.releaseId,{...filter,jurisdiction:'CA'}).trimEnd().split('\r\n').length,1);
});

test('recent reviews follow source jurisdiction, omit undated rows, and break date ties by stable ID',()=>{
 const ca=latestReviewedSources(regulatorySourceRows,'CA');
 const expected=regulatorySourceRows.filter(r=>r.jurisdiction==='CA'&&r.reviewedOn!==null);
 assert.equal(ca.length,expected.length);
 assert.ok(ca.length>0&&ca.every(r=>r.jurisdiction==='CA'&&r.reviewedOn!==null));
 assert.deepEqual(latestReviewedSources([...regulatorySourceRows].reverse(),'CA'),ca);
 assert.equal(latestReviewedSources(regulatorySourceRows,'').length,6);
 assert.deepEqual(latestReviewedSources(regulatorySourceRows,'XX'),[]);
 const fixture=[{...ca[0],id:'b',reviewedOn:'2026-12-02'},{...ca[0],id:'a',reviewedOn:'2026-12-02'},
  {...ca[0],id:'c',reviewedOn:'2026-12-03'},{...ca[0],id:'undated',reviewedOn:null}];
 assert.deepEqual(latestReviewedSources(fixture,'CA').map(r=>r.id),['c','a','b']);
});


test('historical material coverage reconciles role partitions and distinct families without a current ingredient count',()=>{
 const result=historicalMaterialSummary();
 assert.equal(result.observations,17);assert.equal(result.families,6);assert.equal(result.decisions,3);
 assert.deepEqual(Object.fromEntries(result.roles.map(r=>[r.id,r.count])),{'component':12,'component-subset':2,'analyte':2,'test-sample':1});
 assert.equal(result.roles.reduce((n,r)=>n+r.count,0),result.observations);
 const subset=historicalMaterialSummary(reagentRows.filter(r=>r.association_role==='analyte'));
 assert.equal(subset.observations,2);assert.equal(subset.families,1);assert.equal(subset.decisions,1);
 assert.equal(subset.roles.find(r=>r.id==='component').count,0);
 assert.equal(historicalMaterialSummary([]).observations,0);
});
