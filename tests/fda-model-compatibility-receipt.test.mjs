import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const receipt=JSON.parse(readFileSync(new URL('../lanes/d-e-fda-model-compatibility/receipt.json',import.meta.url)));
const release=JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url)));

test('FDA review and distinct decision entries preserve one model-specific observation with three original byte pins',()=>{
  assert.deepEqual(Object.keys(receipt.sources),['K260214-review.pdf','K260214-decision.html','K212183-decision.html']);
  for (const [name,{bytes,sha256,url}] of Object.entries(receipt.sources)) {
    assert.ok(Number.isSafeInteger(bytes)&&bytes>0&&/^[0-9a-f]{64}$/.test(sha256));
    const u=new URL(url);
    assert.equal(u.origin,'https://www.accessdata.fda.gov');
    if (name.endsWith('.pdf')) assert.equal(u.pathname,'/cdrh_docs/reviews/K260214.pdf');
    else assert.equal(u.searchParams.get('ID'),name.slice(0,7));
  }
  const {review_document,decision_entries,observation,shared_decision_model_not_named_in_review_item:unmatched}=receipt.projection;
  assert.deepEqual(decision_entries.map(d=>[d.decision_number,d.decision_date,d.page_last_updated]),[
    ['K260214','2026-09-24','2026-11-30'],['K212183','2023-06-07','2026-11-30'],
  ]);
  assert.deepEqual(Object.keys(observation).sort(),[
    'analyzer_decision_number','id','kind','named_analyzer','page','review_decision_number','review_section','subject_device_name',
  ]);
  assert.deepEqual([observation.review_decision_number,observation.page,observation.review_section,
    observation.analyzer_decision_number,observation.named_analyzer,unmatched],
  ['K260214',1,'II, item 3','K212183','STA R Max 3','STA Compact Max 3']);
  assert.deepEqual(decision_entries[1].device_names_as_filed,[observation.named_analyzer,unmatched]);
  assert.equal(review_document.review_item_date,null);
  assert.equal(review_document.publication_date,null);
  assert.equal(review_document.pdf_created_at,'2026-09-30T19:09:29Z');
  assert.equal(review_document.pdf_modified_at,'2026-09-30T19:09:30Z');
  const existing=release.claims.find(c=>c.originalId==='K212183')?.decisionScope;
  assert.equal(existing?.decisionDate,decision_entries[1].decision_date);
  assert.equal(existing?.deviceName,decision_entries[1].device_names_as_filed.join(', '));
});
