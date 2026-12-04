import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {ordinaryFilingDecisionProof,readFilingDecisionInputs,replayFilingDecisionAudit,
  reportPath,validateFilingDecisionAudit} from '../scripts/validate-ordinary-fda-filing-decision-links.mjs';

const saved=JSON.parse(readFileSync(new URL('../'+reportPath,import.meta.url)));
test('bounded ordinary filings preserve exact separate application and reviewed decision locators',()=>{
 assert.deepEqual(validateFilingDecisionAudit(saved),{reviewedNameOccurrences:34,reviewedListingRelationships:23,
   referencesAsFiled:27,blankApplication:7,exactDecisionPointers:20,distinctReviewedDecisionsReferenced:7,
   referencesWithoutReviewedTarget:7,distinctUnreviewedDecisionKeys:5,newProductIdentityLinks:0,newRuntimeRows:0});
 const exact=saved.rows.find(r=>r.directoryId==='registration-index-0262');
 assert.deepEqual([exact.submittedApplication,exact.listingRow,exact.codeRow,exact.decision.existingClaimId,exact.decision.archiveRow],
   ['K082248',155535,311886,'fda-decision-jpa-k082248',28602]);
 assert(saved.rows.every(r=>!Object.keys(r).some(k=>/name$|address|ingredient|material|title|company|^fei$/i.test(k))));
});

test('blank and out-of-cohort filed values do not become identity or decision links',()=>{
 const blank=saved.rows.find(r=>r.directoryId==='registration-index-0263');
 assert.equal(blank.disposition,'no application recorded');
 assert.equal(blank.submittedApplication,undefined);
 assert.equal(blank.decision,undefined);
 const held=saved.rows.filter(r=>r.submittedApplication==='K983460');
 assert.equal(held.length,3);
 assert(held.every(r=>r.disposition==='no exact reviewed JPA decision target'&&!r.decision));
 const altered=structuredClone(saved);
 altered.rows.find(r=>r.directoryId==='registration-index-0263').decision=saved.rows.find(r=>r.decision).decision;
 assert.throws(()=>validateFilingDecisionAudit(altered),/proof changed/);
});

test('wrong product code, partial application, held origin and duplicate decided owner fail closed',()=>{
 const mutate=[
   x=>{x.directory.rows.find(r=>r.id==='registration-index-0262').code='GGN';},
   x=>{x.directory.rows.find(r=>r.id==='registration-index-0262').application='082248';},
   x=>{x.listingProof.ordinaryAuditLinks[0].state='held-not-exact-in-directory-parity';},
   x=>{x.secondaryReceipt.decisions[0].kNumber='K082248';},
   x=>{x.release.claims.find(r=>r.id==='fda-decision-jpa-k082248').locator='unverified';},
 ];
 for(const [i,fn] of mutate.entries()){
   const input=readFilingDecisionInputs();
   fn(input);
   assert.throws(()=>ordinaryFilingDecisionProof(input),
    [/Other product codes/,/Not an exact 510/,/held archive tuple/,/cohort ownership overlaps/,/decision owner changed/][i]);
 }
});

test('same FDA decision under separate filed name loci is not a product count',()=>{
 const rows=replayFilingDecisionAudit().rows.filter(r=>r.submittedApplication==='K082675');
 assert.equal(rows.length,5);
 assert.equal(new Set(rows.map(r=>r.decision.existingClaimId)).size,1);
 assert.equal(new Set(rows.map(r=>r.nameRow)).size,5);
});
