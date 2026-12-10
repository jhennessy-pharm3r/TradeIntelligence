import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const j=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
test('historical analyzer exposure is the exact scoped projection, not a new canonical finding',()=>{
 const review=j('lanes/d-i-fda-legacy-analyzer-links-20261210/receipt.json');
 const rows=j('lanes/d-i-fda-legacy-analyzer-reader/runtime.json');
 assert.deepEqual(rows,review.exactLegacyRelatedAnalyzerEvidence.map(x=>{
  const r=review.decisionsAndAnalyzerReferences[x.decision];
  return {id:x.decision,device:r.decision['Device Name'],applicant:r.decision.Applicant,decisionDate:r.decision['Decision Date'],decisionUrl:r.decisionPage.publisherUrl,
   summaryUrl:x.source.publisherUrl+'#page='+x.source.physicalPage,physicalPage:x.source.physicalPage,
   analyzers:x.namedAnalyzerApplications.map(id=>{const a=review.decisionsAndAnalyzerReferences[id];return {id,label:a.decision['Device Name'],decisionUrl:a.decisionPage.publisherUrl}})};
 }));
 assert.deepEqual(rows.map(r=>r.id),['K962674','K964718']);
 assert.ok(review.held.K955040&&!JSON.stringify(rows).includes('K955040'));
 assert.equal(j('public/data/release.json').claims.length,122);
});
