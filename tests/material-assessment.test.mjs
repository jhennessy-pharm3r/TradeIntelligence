import assert from 'node:assert/strict';
import test from 'node:test';
import receipt from '../lanes/b-material-ordinary-packaging/receipt.json' with {type:'json'};
import {evaluateMaterialEvidence as evaluate,preparePublicMaterials,publicAssessmentCsv,publicAssessmentExport,materialAssessmentVersion} from '../src/material-assessment/material-assessment.ts';

const load=(examples=receipt.examples,source=receipt.source)=>preparePublicMaterials(examples,source);
const refer={jurisdiction:'GB',topic:'material-reference',date:'2025-09-04'};
const equipment={jurisdiction:'US',topic:'device-record',date:'2026-11-27'};
const canada={jurisdiction:'CA',topic:'device-record',date:'2026-12-02'};
const variant=(x,patch)=>({...x,...patch});
const first=receipt.examples[0];

test('only the exact official five generic source observations project; never a company or product association',()=>{
  const rows=load(); assert.equal(rows.length,5);
  assert.deepEqual(rows.map(r=>r.id),['corrugated-cardboard','pet','glass','aluminium','steel']);
  assert.equal(load([],receipt.source).length,0);
  for(const s of [null,{...receipt.source,url:receipt.source.url+'?untrusted=1'},{...receipt.source,access:{...receipt.source.access,sha256:'a'.repeat(64)}},
    {...receipt.source,reuse:{...receipt.source.reuse,url:'https://example.test'}}])assert.deepEqual(load(receipt.examples,s),[]);
  for(const m of rows){
    const r=evaluate(m,refer);
    assert.equal(r.outcome,'documented-reference');
    assert.equal(r.regulatoryAssessment,'not-assessed');
    assert.equal(r.effectiveFrom,null); assert.equal(r.effectiveThrough,null);
    const [e]=publicAssessmentExport([r]);
    assert.equal(e.product_association,null);
    assert.equal(e.schema,materialAssessmentVersion);
    assert.equal(e.material_source.startsWith(receipt.source.url+'#'),true);
  }
});

test('unresolved and conflicting exact IDs never pass or emit untrusted labels, claims or links',()=>{
  const spoof=variant(first,{canonicalName:'case-specific SECRET',limit:'SECRET',exactProductAssociation:'test'});
  const unresolved=load([spoof])[0], conflict=load([first,spoof])[0];
  assert.equal(unresolved.evidence,'unknown'); assert.equal(conflict.evidence,'conflicting');
  assert.equal(evaluate(unresolved,refer).outcome,'insufficient');
  assert.equal(evaluate(conflict,refer).outcome,'conflicting');
  assert.equal(load([first,first]).length,1);
  assert.deepEqual(load([{...first,materialId:'unknown-test-id'}]),[]);
  for(const m of [unresolved,conflict]){
    const [e]=publicAssessmentExport([evaluate(m,refer)]);
    assert.equal(e.material_source,null);
    assert.equal(e.documented_family,null);
    assert.equal(JSON.stringify(e).includes('SECRET'),false);
  }
});

test('matching administrative receipts are context only; require exact scoped jurisdiction, family and sampled date',()=>{
  const [m]=load();
  const us=evaluate(m,equipment), ca=evaluate(m,canada);
  assert.equal(us.outcome,'source-context-only');assert.deepEqual(us.context.map(w=>w.id),['ecfr-807-39','ecfr-807-97']);
  assert.equal(ca.outcome,'source-context-only');assert.deepEqual(ca.context.map(w=>w.id),['ca-mdr-s26','ca-mdr-s44']);
  assert.deepEqual(evaluate(m,{...equipment,topic:'customs-record'}).context.map(w=>w.id),['ecfr-141-86']);
  assert.equal(evaluate(m,{...equipment,date:'2026-12-02'}).outcome,'not-assessed');
  assert.equal(evaluate(m,{...canada,topic:'customs-record'}).outcome,'not-assessed');
  assert.equal(evaluate(m,{...refer,jurisdiction:'US'}).outcome,'outside-scope');
  assert.equal(evaluate(m,{...refer,date:'2026-12-02'}).outcome,'insufficient');
  assert.equal(evaluate(m,{...refer,topic:'product-link'}).outcome,'insufficient');
  assert.equal(evaluate(m,{...refer,topic:'specialist-only'}).context.length,0);
  assert.equal(evaluate(m,{...refer,topic:'specialist-only'}).outcome,'not-assessed');
  assert.equal(evaluate(m,{...equipment,date:'2026-11-28'}).outcome,'insufficient');
  for(const r of [us,ca]){
    assert.equal(r.regulatoryAssessment,'not-assessed');assert.equal(r.effectiveFrom,null);assert.equal(r.effectiveThrough,null);
    assert.ok(r.missing.includes('Independent qualified review'));
  }
});

test('local CSV and JSON exports project only checked public examples, no other inputs or inferred rules',()=>{
  const [a,b]=load();
  const exact=evaluate(a,equipment), invalid=evaluate(b,{...equipment,date:'private=false'});
  const out=publicAssessmentExport([exact,invalid]);
  assert.equal(out[1].scenario_day,null);
  assert.equal(JSON.stringify(out).includes('private='),false);
  assert.match(out[0].context_urls,/\/on\/2026-11-27\//);
  assert.equal(out.every(x=>x.regulatory_assessment==='not-assessed'),true);
  const csv=publicAssessmentCsv([exact]);
  assert.match(csv,/"context_ids","context_urls","context_locators","context_date_kinds"/);
  assert.match(csv,/"source-context-only","not-assessed"/);
  assert.doesNotMatch(csv,/private|Polyethylene/);
  assert.equal(csv.split('\r\n').length,3);
  assert.equal(publicAssessmentCsv([]),'');
});
