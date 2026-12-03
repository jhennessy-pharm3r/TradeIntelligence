import assert from 'node:assert/strict';
import test from 'node:test';
import {shipmentArchiveCurrent as calendar} from '../src/shipment-archive-current.ts';
import {shipmentReceipt as register,shipmentRows} from '../src/trade-lines/model.ts';

test('integrated archive inventory and row register reconcile exact pinned source grain',()=>{
  assert.equal(calendar.upstream.commit,register.upstreamCommit);
  assert.deepEqual(calendar.unknownMonths,register.unknown);
  assert.equal(calendar.counts.listedMonths,register.periods.length+register.unknown.length);
  assert.deepEqual(calendar.months.filter(m=>m.status==='upstream_zip_and_members').map(m=>m.month).sort(),[...register.periods].sort());
  assert.equal(calendar.counts.upstreamMemberReceipts,register.members.length);
  assert.equal(calendar.counts.distinctUpstreamMemberPayloads,new Set(register.members.map(m=>m[2])).size);
  assert.equal(calendar.archiveScopedCounts.manufacturerFeiSelectedLines,register.counts.feiMatches);
  assert.equal(calendar.archiveScopedCounts.manufacturerNameReviewLines,register.counts.nameReview);
  assert.equal(register.counts.archiveObservations,shipmentRows().length);
  assert.equal(calendar.counts.independentlyReplayedShipmentMonths,0);
  assert.equal(calendar.counts.independentlyAdmittedShipmentLines,0);
  assert.ok(shipmentRows().every(r=>!register.unknown.includes(r.cells.month)));
});
