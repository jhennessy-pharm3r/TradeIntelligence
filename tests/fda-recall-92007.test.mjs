import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {selectFacilityEvidence} from '../src/fda-facility-evidence.ts';
import {historicalRecallEvidenceForFacility,recallEvidenceForFacility} from '../src/fda-recall-evidence.ts';

const load=relative=>JSON.parse(readFileSync(new URL(relative,import.meta.url)));
const receiptBytes=readFileSync(new URL('../lanes/c02-fda-ordinary-recall-92007/receipt.json',import.meta.url));
const receipt=JSON.parse(receiptBytes);
const runtime=load('../src/fda-recall-92007.runtime.json');
const route={page:'organization',q:'',jurisdiction:'US',record:''};
const rows=selectFacilityEvidence(route);
const target=rows.find(row=>row.fei==='2245451');

test('only the sanitized projection of the exact approved receipt reaches the reader',()=>{
  assert.equal(createHash('sha256').update(receiptBytes).digest('hex'),'42b5d62d167ce38ed3a1b3310b3ffefcb13059dff3d33810528f1df9676b9417');
  const {eventId,recallingFirmFei,recallingFirmAsReported,firmInitiatedOn,fdaPostedOn,records}=receipt.projection;
  assert.deepEqual(runtime,{eventId,recallingFirmFei,recallingFirmAsReported,firmInitiatedOn,fdaPostedOn,records,
    apiVintage:receipt.sources[0].sourceLastUpdated});
  const item=historicalRecallEvidenceForFacility(target);
  assert.equal(item.sourceUrl,receipt.sources[0].url);
  assert.deepEqual(item.records.map(r=>r.cdrhRecordId),['199406','199408','199409']);
});

test('one exact facility only, never a nearby FEI, registration, row, or unresolved identity',()=>{
  assert.deepEqual(rows.filter(historicalRecallEvidenceForFacility).map(row=>row.fei),['2245451']);
  for(const change of [{id:'fda-facility-3014240198'},{fei:'3004737529'},{registration:'3004737529'},
    {locator:'Registration.txt, record 72 (header included)'},{kind:'unresolved'}]){
    assert.equal(historicalRecallEvidenceForFacility({...target,...change}),undefined);
  }
});

test('three previously held upstream rows are one separate event, not duplicate 2025, headline, or canonical rows',()=>{
  const old=recallEvidenceForFacility(target);
  const hist=historicalRecallEvidenceForFacility(target);
  assert.deepEqual([old.records.length,old.groups.length,hist.records.length], [7,4,3]);
  for(const m of hist.records)assert(old.records.every(r=>r.cfresId!==m.cdrhRecordId&&r.recallNumber!==m.recallNumber&&r.eventId!==hist.eventId));
  const inventory=load('../docs/parity/stago-fda-event-reconciliation.json');
  const ex=inventory.records.filter(row=>row.sourceKind==='recall'&&row.eventId===hist.eventId);
  assert.equal(ex.length,3);
  assert(ex.every(row=>row.disposition==='held-original-source-review'&&row.targetRecord===null
    &&row.reportedFei===hist.recallingFirmFei&&row.initiated===hist.firmInitiatedOn&&row.published===hist.fdaPostedOn));
  assert.deepEqual(ex.map(r=>r.recallNumber).sort(),hist.records.map(r=>r.recallNumber));
  const coverage=load('../src/stago-fda-event-coverage.runtime.json');
  assert.deepEqual([coverage.counts.verifiedRecallRows,coverage.counts.verifiedRecallEventIds,coverage.counts.heldRecallRows],[7,4,36]);
  const release=JSON.stringify(load('../public/data/release.json'));
  for(const token of [hist.eventId,...hist.records.map(m=>m.recallNumber)])assert(!release.includes('"'+token+'"'));
});
