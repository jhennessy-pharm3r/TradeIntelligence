import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import review from '../docs/audits/biocytex-document-context-review-2026-12-07.json' with {type:'json'};
const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const blob=raw=>createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex');
test('page-context review retains the complete exact original publisher denominator and held scope',()=>{
 const sources=review.sourcePins.map(p=>{const raw=read(p.path);assert.equal(blob(raw),p.gitBlob);return JSON.parse(raw);});
 const [kit,rest,cross]=sources,originals=[...kit.rows,...rest.rows],byURL=new Map(originals.map(r=>[r.requestedUrl,r]));
 assert.equal(byURL.size,119);assert.equal(review.rows.length,119);
 assert.deepEqual(review.rows.map(r=>[r.url,r.refs]),cross.documentReverse.map(r=>[r.url,r.sourceDetailRefs]));
 const byRef=new Map();
 for(const r of review.rows){
   const o=byURL.get(r.url);
   assert(o);assert.deepEqual(r.refs,o.refs);assert.equal(r.originalFingerprint,o.sha256);assert.equal(r.originalPages,o.pageCount);
   assert.equal(r.originalRetrievedAtUtc,o.retrievedAtUtc);
   if(!r.review){assert.equal(r.reviewDisposition,'held-context-unreviewed');continue;}
   assert.equal(r.reviewDisposition,'held-context-candidate');
   const v=r.review;assert(r.refs.includes(v.ref));assert(!byRef.has(v.ref));byRef.set(v.ref,v);
   assert(v.identityLocator.page>=1&&v.identityLocator.page<=r.originalPages);
   for(const f of v.observations){assert(f.locator.page>=1&&f.locator.page<=r.originalPages);assert(f.component&&f.material&&f.locator.section);assert(['supplied-component','sample-anticoagulant-not-kit-constituent','measured-analyte-not-kit-constituent','measured-drug-effect-not-kit-constituent'].includes(f.role));}
 }
 assert.deepEqual([...byRef.keys()].sort(),['7502','7503','CP051']);
 const candidates=[...byRef.values()],obs=candidates.flatMap(v=>v.observations);
 assert.deepEqual(review.summary,{publisherUrls:119,distinctOriginalFingerprints:117,visuallyReviewed:candidates.filter(v=>v.reviewMethod==='first-page-visual-and-text').length,textOnlyReviewed:candidates.filter(v=>v.reviewMethod==='first-page-extracted-text-only').length,unreviewed:116,observations:obs.length,suppliedComponentCandidates:obs.filter(o=>o.role==='supplied-component').length,runtimeAdmissions:0});
 assert.equal(review.summary.visuallyReviewed,2);assert.equal(review.summary.textOnlyReviewed,1);assert.equal(review.summary.observations,20);assert.equal(review.summary.suppliedComponentCandidates,15);
 assert.equal(byRef.get('CP051').observations.find(x=>x.material==='Heparin').role,'sample-anticoagulant-not-kit-constituent');
 assert.equal(byRef.get('CP051').observations.find(x=>x.material==='Paraformaldehyde').sourceConcentration,'2%');
 assert.equal(byRef.get('7502').observations.find(x=>x.component==='R3').sourceRatio,'3:1 (mixture ratio, not kit concentration)');
 assert(byRef.get('7503').observations.filter(x=>x.component==='R3').every(x=>x.species==='not stated'));
});
