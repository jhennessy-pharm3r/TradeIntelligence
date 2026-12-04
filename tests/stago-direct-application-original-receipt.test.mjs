import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import seed from '../docs/audits/stago-direct-application-reagent-crosswalk-2026-12-04.json' with {type:'json'};
import pin from '../docs/audits/stago-direct-application-original-receipt-pin-2026-12-04.json' with {type:'json'};
import directory from '../src/stago-listing-directory.runtime.json' with {type:'json'};
import baseline from '../docs/audits/stago-full-group-portfolio-2026-12-04.json' with {type:'json'};
import release from '../public/data/release.json' with {type:'json'};
import ggn from '../lanes/d-i-fda-ggn-reader/runtime.json' with {type:'json'};
import other from '../lanes/d-i-fda-other-510k-reader/runtime.json' with {type:'json'};
import {productAnalytics} from '../src/product-analytics.ts';
import {buildProduct360,selectProduct360} from '../src/product-360.ts';
const raw=readFileSync(new URL('../docs/audits/stago-direct-application-original-receipt-2026-12-04.json',import.meta.url));
const receipt=JSON.parse(raw);
test('original direct decision receipt is byte-identical to the downloaded artifact member',()=>{
  assert.equal(raw.length,pin.receiptBytes);
  assert.equal(createHash('sha256').update(raw).digest('hex'),pin.receiptSha256);
  assert.equal(createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex'),pin.receiptGitBlob);
  assert.equal(receipt.archive.sha256,pin.originalArchiveSha256);
  assert.equal(receipt.archive.priorPinMatched,true);
  assert.equal(receipt.archive.scannedLogicalRows,101425);
  assert.deepEqual(receipt.upstream,seed.upstream);
});
test('all 34 exact archive decision rows reconcile bidirectionally to public inputs; none admitted by receipt',()=>{
 const direct=seed.direct.filter(r=>/^K\d{6}$/.test(r.application));
 assert.equal(direct.length,34);
 assert.deepEqual(new Set(receipt.rows.map(r=>r.application)),new Set(direct.map(r=>r.application)));
 assert.equal(new Set(receipt.rows.map(r=>r.decision.recordNumber)).size,34);
 const expected=baseline.publicApplicationEdges.filter(r=>r.decisions.length&&/^K\d{6}$/.test(r.application));
 assert.deepEqual(new Set(receipt.rows.map(r=>r.application)),new Set(expected.map(r=>r.application)));
 let refs=0,primary=0;
 for(const row of receipt.rows){
  const input=direct.find(r=>r.application===row.application);
  const edge=expected.find(r=>r.application===row.application);
  assert.equal(row.upstreamDirectOrdinal,input.ordinal);
  assert.deepEqual(row.listingOrdinals,edge.listingOrdinals);
  assert.deepEqual(row.udiOrdinals,edge.udiOrdinals);
  assert.equal(row.status,'original-archive-matched');
  assert.equal(row.publicationStatus,'held');
  assert.equal(row.currentHolder,'unknown');
  assert.equal(row.exactProductIdentity,'unresolved');
  assert.deepEqual(row.archiveRecordNumbers,[row.decision.recordNumber]);
  for(const k of ['applicant','deviceName','decisionDate','productCode'])assert.equal(row.decision[k].trim().toLowerCase(),input[k].trim().toLowerCase());
  const listings=directory.rows.filter(r=>r.application===row.application).map(r=>({id:r.id,fei:r.fei,establishment:r.establishment,label:r.label,productCode:r.code}));
  assert.deepEqual(row.directoryReferences,listings);
  refs+=listings.length;
  if(listings.some(r=>r.productCode===row.decision.productCode))primary++;
 }
 assert.equal(refs,96);assert.equal(primary,22);
 assert.equal(receipt.coverage.archiveMatched,34);
 assert.equal(receipt.coverage.upstreamFieldsAgree,34);
 assert.equal(receipt.coverage.integrated,0);
 assert(!receipt.rows.some(r=>r.application==='DEN180017'));
});

test('the original direct decisions validate the 34 existing Product 360 keys without creating a second application population',()=>{
 const canonical=release.claims.filter(c=>c.decisionScope?.productCode==='JPA').map(c=>c.decisionScope);
 const historical=[...ggn.decisions.map(d=>({kNumber:d.kNumber,applicant:d.applicantAsFiled,deviceName:d.deviceNameAsFiled,decisionDate:d.decisionDate,decisionCode:d.decisionCode,productCode:d.productCode,submissionType:d.submissionType,recordNumber:d.archiveRecordNumber})),...other.decisions];
 assert.equal(canonical.length,8);assert.equal(historical.length,26);
 const combined=[...canonical,...historical];
 const byKey=new Map(combined.map(d=>[d.kNumber,d]));
 assert.equal(combined.length,34);assert.equal(byKey.size,34);
 assert.deepEqual(new Set(byKey.keys()),new Set(receipt.rows.map(r=>r.application)));
 const route={page:'products',q:'',jurisdiction:'US',record:''};
 const decisions=productAnalytics(release,route).cohorts.flatMap(c=>c.rows).filter(r=>['decision','supporting-decision','denovo'].includes(r.kind));
 const graph=buildProduct360(release);
 const applications=[...graph.nodes.values()].filter(n=>n.kind==='application');
 assert.equal(decisions.length,128);assert.equal(applications.length,128);
 assert.equal(new Set(decisions.map(d=>d.sourceIdentifier)).size,128);
 assert.equal(new Set(applications.map(n=>n.identifier)).size,128);
 let primary=0,otherCodes=0;
 for(const row of receipt.rows){
   const d=byKey.get(row.application);
   for(const key of ['applicant','deviceName','decisionDate','decisionCode','productCode','submissionType','recordNumber'])assert.equal(d[key],row.decision[key],row.application+' '+key);
   const selected=decisions.filter(o=>o.sourceIdentifier===row.application);
   assert.equal(selected.length,1);assert.equal(selected[0].asFiledParty,d.applicant);assert.equal(selected[0].eventDate,d.decisionDate);assert.equal(selected[0].identityContext,d.productCode);
   const dossier=selectProduct360(graph,{...route,q:row.application}).filter(x=>x.node.kind==='application');
   assert.equal(dossier.length,1);
   for(const l of row.directoryReferences){
     const present=dossier[0].related.some(x=>x.node.id==='listing:'+l.id&&x.relation==='listing-application-primary-code');
     if(l.productCode===row.decision.productCode){assert(present);primary++;}
     else {assert(!present);otherCodes++;}
   }
 }
 assert.equal(primary,66);assert.equal(otherCodes,30);
 assert.equal(receipt.rows.reduce((n,r)=>n+r.udiOrdinals.length,0),38);
 assert.equal(new Set(receipt.rows.flatMap(r=>r.udiOrdinals)).size,24);
});
