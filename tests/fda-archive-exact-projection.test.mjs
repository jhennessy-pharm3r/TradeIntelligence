import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {fdaHistoricalEvidence,fdaVerifiedIndividualPage} from '../src/fda-historical-decisions.ts';
import {parseRoute} from '../src/model.ts';
const j=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));

test('23 already-included decisions gain exact verified page links without creating records',()=>{
 const receipt=j('lanes/d-i-fda-archive-exact-20261210/receipt.json');
 const projection=j('lanes/d-i-fda-archive-exact-reader/runtime.json');
 assert.equal(receipt.newDecisions,0);
 assert.equal(receipt.heldCount,0);
 assert.deepEqual(projection,receipt.accepted.map(({kNumber,sha256})=>({kNumber,sha256})));
 const view=fdaHistoricalEvidence(parseRoute('#/products?country=US'));
 assert.equal(view.rows.length,26);
 assert.equal(new Set(view.rows.map(r=>r.kNumber)).size,26);
 const archives=view.rows.filter(r=>!r.source);
 assert.equal(archives.length,23);
 for(const r of archives){
  const exact=receipt.accepted.find(x=>x.kNumber===r.kNumber);
  assert.deepEqual(fdaVerifiedIndividualPage(r),{url:exact.url,sha256:exact.sha256});
  assert.equal(r.archiveRecordNumber,exact.archiveRecordNumber);
 }
 assert.equal(fdaVerifiedIndividualPage({...archives[0],kNumber:'K955040'}),undefined);
 assert.equal(j('public/data/release.json').claims.length,122);
});
