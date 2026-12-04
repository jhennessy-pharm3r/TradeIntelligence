import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import audit from '../docs/audits/stago-full-group-portfolio-2026-12-04.json' with {type:'json'};
import pins from '../docs/audits/stago-fda-all-partition-gap-replay-2026-12-04.json' with {type:'json'};
import receipt from '../docs/audits/stago-fda-group-applicant-original-receipt-2026-12-04.json' with {type:'json'};
test('original group-applicant discovery is exact, bounded and held',()=>{
 const bytes=readFileSync(new URL('../docs/audits/stago-fda-group-applicant-original-receipt-2026-12-04.json',import.meta.url));
 assert.equal(createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex'),'7322e7d5b563883d6952bdd83ff437413a44415a');
 assert.deepEqual(receipt.summary,{originalRowsScanned:176902,knownApplicationRows:131,newCandidateRows:31,distinctCandidateKeys:31,distinctiveApplicantRows:1,historicalScopedRows:30,duplicateKeys:0,admitted:0});
 assert.equal(receipt.rows.length,31);assert.equal(new Set(receipt.rows.map(r=>r.application)).size,31);
 const known=new Set(audit.publicApplicationEdges.map(r=>r.application));
 for(const [partition,p] of Object.entries(receipt.archivePins)){
   const original=pins.archives[partition];
   assert.equal(p.sha256,original.sha256);assert.equal(p.url,original.url);assert.deepEqual(p.member,original.member);
 }
 for(const row of receipt.rows){
   assert(!known.has(row.application));assert.match(row.application,/^K\d{6}$/);
   assert.equal(row.publicationStatus,'held');assert.equal(row.currentHolder,'unknown');assert.equal(row.productLine,'unresolved');
   assert.ok(row.logicalRecord>=2&&row.logicalRecord<=pins.archives[row.archivePartition].scannedLogicalRows+1);
   if(row.discoveryBasis!=='distinctive-group-applicant-name'){assert.ok(row.productMarker);assert.equal(row.knownListingCode,true);}
 }
 assert.deepEqual(receipt.rows.filter(r=>r.discoveryBasis==='distinctive-group-applicant-name').map(r=>r.application),['K263879']);
});
