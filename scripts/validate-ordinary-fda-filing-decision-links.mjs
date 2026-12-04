import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {decisionClaim,decisionGrain} from '../src/decision-policy.ts';

const root=fileURLToPath(new URL('..',import.meta.url));
const paths={
 listingProof:'lanes/c04-ordinary-listing-proof-bridge/receipt.json',
 directory:'src/stago-listing-directory.runtime.json',
 decisions:'lanes/d-e-decisions/decision-receipt.json',
 secondaryReceipt:'lanes/d-i-fda-other-510k/receipt.json',
 ggnReceipt:'lanes/d-i-fda-ggn-decisions/receipt.json',
 release:'public/data/release.json',
};
export const reportPath='docs/audits/ordinary-fda-filing-decision-links.json';
const kPattern=/^K\d{6}$/;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const sha=data=>createHash('sha256').update(data).digest('hex');
const read=path=>readFileSync(join(root,path));
const load=path=>JSON.parse(read(path));

export function readFilingDecisionInputs(){
 return Object.fromEntries(Object.entries(paths).map(([key,path])=>[key,load(path)]));
}

export function ordinaryFilingDecisionProof({listingProof,directory,decisions,secondaryReceipt,ggnReceipt,release}){
 assert.equal(directory.upstream.commit,listingProof.upstreamDirectoryCommit);
 assert.deepEqual(listingProof.locatorColumnOrder,['registration_listing','Listing_PCD','Listing_Proprietary_Name']);
 assert.equal(listingProof.grains.reviewedNameOccurrences,34);
 assert.equal(listingProof.grains.reviewedListingRelationships,23);
 const legalArchives=['registration_listing','Listing_PCD','Listing_Proprietary_Name'].map(table=>{
   const [source,...duplicates]=listingProof.archiveSources.filter(a=>a.table===table);
   assert(source&&!duplicates.length);
   assert.match(source.sha256,/^[0-9a-f]{64}$/);
   return {member:source.member,sha256:source.sha256,packagingDate:source.packagingDate};
 });
 assert.deepEqual([secondaryReceipt.fdaArchive.sha256,secondaryReceipt.fdaArchive.member],
   [decisions.source.sha256,decisions.archive.member]);
 assert.deepEqual([ggnReceipt.originalArchive.sha256,ggnReceipt.originalArchive.member],
   [decisions.source.sha256,decisions.archive.member]);
 assert.match(decisions.source.sha256,/^[0-9a-f]{64}$/);
 const decisionLookup=new Map(), secondaryKeys=new Set();
 const claims=release.claims.filter(c=>c.grain===decisionGrain);
 assert.equal(claims.length,decisions.rows.length);
 assert.deepEqual(release.sources.find(s=>s.id===decisions.source.id),decisions.source);
 for(const row of decisions.rows){
   assert.match(row.kNumber,kPattern);
   assert.equal(row.productCode,'JPA');
   assert(Number.isSafeInteger(row.recordNumber)&&row.recordNumber>1);
   assert(!decisionLookup.has(row.kNumber),'Duplicate canonical decision identifier');
   const claim=claims.find(c=>c.originalId===row.kNumber);
   assert.deepEqual(claim,decisionClaim(row),'Existing decision owner changed');
   decisionLookup.set(row.kNumber,{row,claim});
 }
 for(const row of [...secondaryReceipt.decisions,...ggnReceipt.selectedDecisions]){
   assert.match(row.kNumber,kPattern);
   assert.notEqual(row.productCode,'JPA','Secondary control must not add a JPA record');
   assert(!secondaryKeys.has(row.kNumber)&&!decisionLookup.has(row.kNumber),'Decision cohort ownership overlaps');
   secondaryKeys.add(row.kNumber);
 }

 assert.equal(secondaryKeys.size,26);
 const byRow=new Map();
 for(const r of directory.rows){
   assert(!byRow.has(r.id),'Directory ID repeats');
   byRow.set(r.id,r);
 }
 const claimsUsed=new Set(), unreviewedKeys=new Set(), observedDir=new Set(), uniqueListings=new Set();
 let referenced=0, blank=0;
 const rows=listingProof.ordinaryAuditLinks.map(anchor=>{
   const {existingDirectoryId:id,registrationListingId,proprietaryNameId,archiveLocators:[listingRow,codeRow,nameRow]}=anchor;
   assert.equal(anchor.state,'exact-filing-tuple-present','No authority to link a held archive tuple');
   assert.match(id,/^registration-index-\d{4}$/);
   assert(!observedDir.has(id),'Ordinary filing occurrence repeated');
   observedDir.add(id);
   uniqueListings.add(registrationListingId);
   assert(anchor.archiveLocators.length===3&&[listingRow,codeRow,nameRow].every(n=>Number.isSafeInteger(n)&&n>1));
   const tuple=byRow.get(id);
   assert(tuple,'Verified filing is missing its exact directory key');
   assert.equal(tuple.fei,anchor.fei,'Verified filing differs from exact selected source tuple');
   assert.equal(tuple.code,'JPA','Other product codes are outside this proof');
   const k=tuple.application;
   const base={directoryId:id,registrationListingId,proprietaryNameId,listingRow,codeRow,nameRow};
   if(k===null){blank++; return {...base,disposition:'no application recorded'};}
   assert.match(k,kPattern,'Not an exact 510(k) identifier in the filed application field');
   referenced++;
   const owner=decisionLookup.get(k);
   if(!owner){
     assert(!secondaryKeys.has(k),'Existing non-JPA decision ID needs separate product-code adjudication');
     unreviewedKeys.add(k);
     return {...base,submittedApplication:k,disposition:'no exact reviewed JPA decision target'};
   }
   claimsUsed.add(k);
   return {...base,submittedApplication:k,disposition:'filed application references same reviewed decision ID',
     decision:{existingClaimId:owner.claim.id,archiveRow:owner.row.recordNumber,documentedDate:owner.row.decisionDate}};
 }).sort((a,b)=>cmp(a.directoryId,b.directoryId));
 const matched=rows.filter(r=>r.decision).length;
 assert.deepEqual([rows.length,uniqueListings.size],[34,23]);
 return {
   archiveSourcePins:{filing:legalArchives,decision:{member:decisions.archive.member,
     sha256:decisions.source.sha256,packagingDate:decisions.archive.memberDate}},
   counts:{reviewedNameOccurrences:rows.length,reviewedListingRelationships:uniqueListings.size,
     referencesAsFiled:referenced,blankApplication:blank,exactDecisionPointers:matched,
     distinctReviewedDecisionsReferenced:claimsUsed.size,referencesWithoutReviewedTarget:referenced-matched,
     distinctUnreviewedDecisionKeys:unreviewedKeys.size,newProductIdentityLinks:0,newRuntimeRows:0},
   rows,
 };
}

export function replayFilingDecisionAudit(){
 const scope=readFilingDecisionInputs();
 for(const input of [paths.directory,'lanes/d-fda-listings/receipt.json','lanes/d-ordinary-equipment-cohort/receipt.json','lanes/d-fda-listing-parity/receipt.json']){
   assert.equal(scope.listingProof.sourceInputs.find(s=>s.path===input)?.sha256,sha(read(input)),'Existing archive input pin differs: '+input);
 }
 return {schemaVersion:1,purpose:'Same exact FDA filed application identifier and product code; not product identity.',
   inputs:Object.values(paths).filter(p=>p!==paths.release).map(path=>({path,sha256:sha(read(path))})),
   ...ordinaryFilingDecisionProof(scope)};
}

export function validateFilingDecisionAudit(saved){
 const replay=replayFilingDecisionAudit();
 assert.deepEqual(saved,replay,'Filing-to-decision proof changed; review before refreshing the pinned audit');
 return replay.counts;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 if(process.argv[2]==='--emit')process.stdout.write(JSON.stringify(replayFilingDecisionAudit(),null,2)+'\n');
 else console.log(JSON.stringify(validateFilingDecisionAudit(load(reportPath))));
}
