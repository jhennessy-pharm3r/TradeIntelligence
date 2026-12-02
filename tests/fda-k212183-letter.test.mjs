import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {decisionLetterFor} from '../src/fda-k212183-letter.ts';
import {decisionSource,decisionClaim,decisionRows} from '../src/decision-policy.ts';
import {parseRoute,validateRelease} from '../src/model.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';

const input=n=>readFileSync(new URL(n,import.meta.url));
const claim=decisionClaim(decisionRows.find(row=>row.kNumber==='K212183'));
const route=parseRoute('#/products?q=K212183&country=US&record=fda-decision-jpa-k212183');
const source=decisionSource;

test('official first-page card exactly projects the reviewed source fields without document or detail URL',()=>{
  const bytes=input('../lanes/d-e-i-k212183-letter/receipt.json');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'3bff4bec9fe00b3f73691be84db17b9c487345992c49f3fd09bea0267488c570');
  const receipt=JSON.parse(bytes);
  const {existingArchiveReceiptSha256,...observations}=receipt.observations;
  const oldArchive=input('../lanes/d-e-decisions/decision-receipt.json');
  assert.equal(createHash('sha256').update(oldArchive).digest('hex'),existingArchiveReceiptSha256);
  const {sha256,locator}=receipt.sources.find(s=>s.name==='letter.pdf');
  const projected=JSON.parse(input('../lanes/d-e-i-k212183-letter-reader/runtime.json'));
  assert.deepEqual(projected,{publisher:receipt.publisher,reviewedOn:receipt.reviewedOn,...observations,letter:{sha256,locator}});
  assert.deepEqual(decisionLetterFor(route,claim,source),projected);
  assert.deepEqual(decisionLetterFor({...route,jurisdiction:'',q:''},claim,source),projected);
  assert.doesNotMatch(JSON.stringify(projected),/www\.|\.pdf["/]|detail.html|529b340d|originalDocumentPages|address|review results/i);
});

test('only the anchored original archive claim, exact FDA source, and active Products detail are eligible',()=>{
  for(const x of [{page:'evidence'},{page:'regulation'},{page:'organization'},{page:'partners'},{record:''},
    {record:'fda-decision-jpa-k082248'},{jurisdiction:'FR'},{q:'K260214'},{q:'DEN180017'}]){
    assert.equal(decisionLetterFor({...route,...x},claim,source),undefined);
  }
  for(const x of [{id:'fda-decision-jpa-k082248'},{originalId:'K082248'},{locator:'wrong record'},{date:'2023-06-08'},
    {jurisdiction:'FR'},{sourceId:'different'},{decisionScope:{...claim.decisionScope,recordNumber:68442}},
    {decisionScope:{...claim.decisionScope,deviceName:'Other model'}},{decisionScope:{...claim.decisionScope,productCode:'QFR'}}]){
    assert.equal(decisionLetterFor(route,{...claim,...x},source),undefined);
  }
  for(const x of [{id:'other'},{sha256:'other'},{url:'https://www.fda.gov/'},{publisher:'unknown'},{retrievedAt:'2026-12-02'}]){
    assert.equal(decisionLetterFor(route,claim,{...source,...x}),undefined);
  }
  const release=validateRelease(JSON.parse(input('../public/data/release.json')));
  assert.equal(release.claims.filter(c=>c.originalId==='K212183').length,1);
  const exact=evidenceExportRows(release,{...route,page:'evidence'});
  assert.equal(exact.length,1);
  assert.equal(exact[0].source_url,source.url);
  assert.ok(!release.sources.some(s=>s.sha256===decisionLetterFor(route,claim,source).letter.sha256));
  assert.doesNotMatch(JSON.stringify(exact),/e3dd4745|K212183\.pdf|first-page letter/);
});
