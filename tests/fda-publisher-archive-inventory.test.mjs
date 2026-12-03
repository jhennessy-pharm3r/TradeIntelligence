import assert from 'node:assert/strict';
import test from 'node:test';
import witness from '../lanes/g-publisher-archive-inventory/receipt.json' with {type:'json'};
import {shipmentArchiveCurrent} from '../src/shipment-archive-current.ts';
import {publisherArchiveInventory,reconcilePublisherInventory} from '../src/fda-publisher-archive-inventory.ts';
test('publisher inventory extends the pinned 130 month cohort by exactly one unknown period',()=>{
 const r=publisherArchiveInventory;
 assert.equal(r.listedCount,131);
 assert.equal(r.pinnedWholeZipCount,128);
 assert.deepEqual(r.noPinnedWholeZipReceipt,['2021-07','2025-03','2026-11']);
 assert.deepEqual(r.newlyListed,['2026-11']);
 assert.equal(shipmentArchiveCurrent.counts.listedMonths,130);
 assert.equal(shipmentArchiveCurrent.counts.independentlyReplayedShipmentMonths,0);
 assert.equal(shipmentArchiveCurrent.counts.independentlyAdmittedShipmentLines,0);
 assert.equal(shipmentArchiveCurrent.months.some(m=>m.month==='2026-11'),false);
});
test('publisher inventory does not silently admit unverified source months or accept bad pins',()=>{
 for(const edit of [v=>v.sourceSha256='0'.repeat(64),v=>v.listedMonths.pop(),v=>v.newlyListed=['2026-10'],v=>v.noPinnedWholeZipReceipt.pop(),v=>v.acquisition.overallRunStatus='success']){
  const v=structuredClone(witness);edit(v);
  assert.throws(()=>reconcilePublisherInventory(shipmentArchiveCurrent.months,v),/mismatch/);
 }
 const rows=shipmentArchiveCurrent.months.map(x=>x.month==='2025-03'?{...x,status:'upstream_zip_and_members'}:x);
 assert.throws(()=>reconcilePublisherInventory(rows,witness),/coverage mismatch/);
});
