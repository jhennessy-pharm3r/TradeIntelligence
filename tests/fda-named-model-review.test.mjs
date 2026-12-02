import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {modelReviewForDecision} from '../src/fda-named-model-review.ts';
import {validateRelease} from '../src/model.ts';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const lane='../lanes/d-e-fda-model-compatibility/';
const receipt=load(lane+'receipt.json');
const runtime=load(lane+'runtime.json');
const release=validateRelease(load('../public/data/release.json'));
const anchor=release.claims.find(c=>c.id==='fda-decision-jpa-k212183');
const source=release.sources.find(s=>s.id===anchor.sourceId);

test('a deliberately minimal runtime projection matches the exact source-only PDF item and two entries',()=>{
  const {review_document:doc,observation:row,decision_entries:entries}=receipt.projection;
  const file=receipt.sources['K260214-review.pdf'];
  assert.deepEqual(runtime,{
    namedAnalyzer:row.named_analyzer,analyzerDecision:row.analyzer_decision_number,
    notNamedAnalyzer:receipt.projection.shared_decision_model_not_named_in_review_item,reviewDecision:row.review_decision_number,
    reviewSubject:row.subject_device_name,page:row.page,item:row.review_section,
    reviewFile:{url:file.url,sha256:file.sha256,bytes:file.bytes,createdAt:doc.pdf_created_at,modifiedAt:doc.pdf_modified_at,retrievedOn:receipt.retrieved_on},
    decisionEntries:entries.map(e=>({decision:e.decision_number,date:e.decision_date,pageUpdated:e.page_last_updated,asFiledNames:e.device_names_as_filed})),
  });
  assert.equal(runtime.namedAnalyzer,'STA R Max 3');
  assert.equal(runtime.notNamedAnalyzer,'STA Compact Max 3');
  assert.equal(doc.review_item_date,null);
  assert.equal(doc.publication_date,null);
  assert.equal(release.claims.some(c=>c.originalId==='K260214'),false);
  assert.equal(release.sources.some(s=>s.url===file.url),false);
});

test('the public FDA K212183 detail alone can show the supplemental model review',()=>{
  const matches=release.claims.filter(c=>modelReviewForDecision(c,release.sources.find(s=>s.id===c.sourceId)));
  assert.deepEqual(matches.map(c=>c.id),[anchor.id]);
  assert.deepEqual(modelReviewForDecision(anchor,source),runtime);
  for(const change of [
    {id:'fda-decision-jpa-k260214'},{originalId:'K260214'},{topic:'organization'},{jurisdiction:'FR'},
    {locator:anchor.locator.replace('68441','68442')},{date:'2026-09-24'},{sourceId:'other-source'},
    {title:'STA Compact Max 3'},{decisionScope:{...anchor.decisionScope,deviceName:'STA Compact Max 3'}},
    {decisionScope:{...anchor.decisionScope,decisionDate:'2026-09-24'}},
    {decisionScope:{...anchor.decisionScope,kNumber:'K260214'}},
  ])assert.equal(modelReviewForDecision({...anchor,...change},source),undefined);
  for(const changed of [
    {...source,id:'other-source'},{...source,sha256:'a'.repeat(64)},
    {...source,url:'https://example.org/other.zip'},{...source,accessMethod:'official-index'},
  ])assert.equal(modelReviewForDecision(anchor,changed),undefined);
});
