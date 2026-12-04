import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import base from '../docs/audits/stago-full-group-portfolio-2026-12-04.json' with {type:'json'};
import directory from '../src/stago-listing-directory.runtime.json' with {type:'json'};
import receipt from '../docs/audits/stago-fda-all-partition-gap-replay-2026-12-04.json' with {type:'json'};

test('exact original gap replay preserves all five pinned sources and 96 public references',()=>{
  const bytes=readFileSync(new URL('../docs/audits/stago-fda-all-partition-gap-replay-2026-12-04.json',import.meta.url));
  const blob=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
  assert.equal(blob,'79b9d17d6eb8f5e0cd02505744c38e1de6211fd9');
  const keys=base.publicApplicationEdges.filter(x=>!x.decisions.length);
  assert.equal(keys.length,96);assert.deepEqual(receipt.rows.map(x=>x.application),keys.map(x=>x.application));
  assert.equal(receipt.coverage.archiveMatched,96);assert.equal(receipt.coverage.integrated,0);
  assert.equal(receipt.coverage.scannedLogicalRows,176902);
  const counts={pmn7680:1,pmn8185:4,pmn8690:29,pmn9195:36,pmn96cur:26};
  assert.deepEqual(Object.keys(receipt.archives),Object.keys(counts));
  for(const [key,count] of Object.entries(counts)){
    const a=receipt.archives[key];assert.equal(a.url,'https://www.accessdata.fda.gov/premarket/ftparea/'+key+'.zip');
    assert.match(a.sha256,/^[a-f0-9]{64}$/);assert.equal(a.member.packagedOn,'2026-11-30');
    if(!a.priorPinMatched)assert.equal(a.repeatCaptureSha256,a.sha256);
    assert.equal(receipt.rows.filter(x=>x.archivePartition===key).length,count);
  }
  assert.equal(Object.values(receipt.archives).reduce((n,a)=>n+a.scannedLogicalRows,0),176902);
  const seen=new Set();
  for(const row of receipt.rows){
    const edge=keys.find(x=>x.application===row.application);
    assert.deepEqual(row.listingOrdinals,edge.listingOrdinals);assert.deepEqual(row.udiOrdinals,edge.udiOrdinals);
    assert.equal(row.status,'original-archive-matched');assert.equal(row.decision.application,row.application);
    assert.equal(row.currentHolder,'unknown');assert.equal(row.exactProductIdentity,'unresolved');assert.equal(row.publicationStatus,'held');
    assert.deepEqual(row.archiveRecordNumbers,[row.decision.recordNumber]);
    assert.ok(row.decision.recordNumber>=2&&row.decision.recordNumber<=receipt.archives[row.archivePartition].scannedLogicalRows+1);
    const locator=row.archivePartition+':'+row.decision.recordNumber;assert.ok(!seen.has(locator));seen.add(locator);
    assert.deepEqual(row.directoryReferences,directory.rows.filter(v=>v.application===row.application).map(v=>({id:v.id,fei:v.fei,establishment:v.establishment,label:v.label,productCode:v.code})));
  }
  assert.equal(receipt.rows.filter(x=>x.decision.decisionCode==='SESK').length,3);
  assert.deepEqual(receipt.rows.filter(x=>x.htmlDifferences?.length).map(x=>[x.application,x.htmlDifferences]),[['K861190',['deviceName']]]);
});
test('exact application/code associations respect both pre-existing held label keys and keep UDI-only keys separate',()=>{
  const held=new Set(['registration-index-0301','registration-index-0369']);
  const rows=receipt.rows;
  const eligible=r=>r.directoryReferences.filter(d=>d.productCode===r.decision.productCode&&!held.has(d.id));
  assert.equal(rows.flatMap(r=>r.directoryReferences).length,222);
  assert.equal(rows.flatMap(eligible).length,211);
  assert.equal(rows.filter(r=>eligible(r).length>0).length,93);
  assert.deepEqual(rows.filter(r=>!eligible(r).length).map(r=>r.application),['K895255','K910286','K920981']);
  assert.ok(rows.every(r=>r.applicantComparison==='different-or-unmatched-literal-names-not-ownership'));
});
