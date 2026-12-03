import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {coverageSummary} from '../scripts/reconcile-stago-fda-events.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const ledger=read('docs/parity/stago-fda-event-reconciliation.json');
const recall=read('lanes/c-g-fda-recall/recall-runtime.json');
const enforcement=read('lanes/c-g-fda-enforcement/enforcement-runtime.json');
const summary=read('src/stago-fda-event-coverage.runtime.json');
test('all pinned source rows have one disposition, exact source overlap and independently checked target anchors',()=>{
 const {records,counts}=ledger;assert.equal(records.length,70);assert.equal(new Set(records.map(x=>x.sourceKey)).size,70);
 assert.equal(counts.recallRows,43);assert.equal(counts.enforcementRows,27);assert.equal(counts.exactCrossSourcePairs,27);assert.equal(counts.identityConflicts,0);
 assert.equal(counts.verifiedRecallRows,7);assert.equal(counts.verifiedEnforcementRows,7);assert.equal(counts.heldRecallRows,36);assert.equal(counts.heldEnforcementRows,20);
 const byKey=new Map(records.map(r=>[r.sourceKey,r]));
 for(const row of records){
  assert(row.sourceOrdinal>0);assert.equal(row.sourceBlob,ledger.upstream.sources.find(s=>s.kind===row.sourceKind).blob);
  if(row.counterpartSourceKey){const other=byKey.get(row.counterpartSourceKey);assert(other);assert.equal(other.counterpartSourceKey,row.sourceKey);assert.equal(other.identityKey,row.identityKey);assert.notEqual(other.sourceKind,row.sourceKind);}
  if(row.sourceKind==='enforcement')assert.equal(row.reportedFei,null);
  if(row.disposition==='held-original-source-review'){assert.equal(row.targetRecord,null);continue;}
  assert.equal(row.disposition,'accepted-existing-verified-reader');
  const target=(row.sourceKind==='recall'?recall.records:enforcement).find(v=>v.recallNumber===row.recallNumber);assert(target);assert.equal(row.eventId,target.eventId);assert.equal(row.recallingFirm,target.recallingFirm);assert.equal(row.initiated,target.initiated);assert.equal(row.published,row.sourceKind==='recall'?target.posted:target.issued);if(row.sourceKind==='recall')assert.equal(row.reportedFei,target.fei);
  assert.equal(row.targetRecord.route,summary.verifiedReader);
 }
 for(const kind of ['recall','enforcement'])assert.deepEqual(records.filter(r=>r.sourceKind===kind).map(r=>r.sourceOrdinal),Array.from({length:kind==='recall'?43:27},(_,i)=>i+1));
 assert.deepEqual(summary,coverageSummary(ledger));assert(!JSON.stringify(summary).includes('Z-3047-2026'));assert(!JSON.stringify(summary).includes('identityKey'));
});
