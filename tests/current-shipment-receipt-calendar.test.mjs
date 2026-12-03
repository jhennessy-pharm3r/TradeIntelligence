import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {projectCurrentShipmentArchive} from '../scripts/build-current-shipment-receipt-calendar.mjs';
import {shipmentArchiveCurrent} from '../src/shipment-archive-current.ts';
const raw=path=>readFileSync(new URL('../'+path,import.meta.url));
const receipt=raw('lanes/g-current-archive-receipt-reconciliation/receipt.json');
const historical=raw('lanes/g-trade-coverage-batch/shipment-receipt-runtime.json');
const inputs=()=>[JSON.parse(receipt),JSON.parse(historical)];

test('current calendar projects only checked upstream facts and keeps prior summary not a second calendar',()=>{
  assert.equal(createHash('sha256').update(receipt).digest('hex'),'efc6dfaadf29ad753f051f380470f04d9044dcda13ce03e9ca216089b9dfd8ca');
  const current=projectCurrentShipmentArchive(...inputs());
  assert.deepEqual(current,shipmentArchiveCurrent);
  assert.deepEqual(current.counts,{listedMonths:130,upstreamWholeZipMonths:128,upstreamMemberReceipts:556,
    distinctUpstreamMemberPayloads:555,unknownMonths:2,independentlyReplayedShipmentMonths:0,independentlyAdmittedShipmentLines:0});
  assert.equal(current.historical.counts.upstreamReceiptMonths,67);
  assert.equal(current.historical.upgradedMonth,'2026-10');
  assert.equal(current.historical.months,undefined);
  assert.equal(current.months.at(-1).status,'upstream_zip_and_members');
  assert.deepEqual(current.overlappingPayloadMonths,['2024-10','2024-11']);
  assert.deepEqual(current.months.filter(x=>x.status==='unknown'),[
    {month:'2021-07',status:'unknown',memberReceipts:null},{month:'2025-03',status:'unknown',memberReceipts:null}]);
  assert.ok(current.months.every(r=>Object.keys(r).join()==='month,status,memberReceipts'));
  assert.doesNotMatch(JSON.stringify(current),/sha256ReportedByUpstream|bytesReportedByUpstream|compressedSha256|registration_rows|reported_names|official_source/);
});

test('current projection rejects tampering or accidental promotion',()=>{
  const mutate=(edit,match)=>{
    const a=inputs();
    edit(...a);
    assert.throws(()=>projectCurrentShipmentArchive(...a),match);
  };
  mutate(a=>a.months[1].month=a.months[0].month,/ordered distinct/);
  mutate(a=>a.months.find(r=>r.month==='2021-07').counts={},/unknown must not contain numbers/);
  mutate(a=>a.months[0].independentObservedRows=0,/independent replay state/);
  mutate(a=>a.overlap.months=['2024-09','2024-10'],/repeated payload/);
  mutate(a=>a.summary.upstreamArchiveScopedManufacturerFeiSelectedLines++,/summary drift/);
  mutate((a,b)=>b.counts.upstreamReceiptMonths++,/historical comparator drift/);
});

test('canonical release remains the exact existing refusal-only trade claims',()=>{
  const canonical=raw('public/data/release.json');
  assert.equal(createHash('sha256').update(canonical).digest('hex'),'ce78d4e9a1db6e8b9040de3550693e6165c41e178059b5b5f9d94bc148d990d9');
  const released=JSON.parse(canonical);
  const trade=released.claims.filter(c=>c.topic==='trade');
  assert.equal(trade.length,2);
  assert.ok(trade.every(c=>c.grain==='FDA refusal line'));
});
