import {publisherArchiveInventory} from './fda-publisher-archive-inventory.ts';
import {shipmentArchiveCurrent} from './shipment-archive-current.ts';

/** Two inventories, one current denominator. Neither proves original replay. */
export const archiveMetricDefinition={id:'upstream-archive-receipt-coverage',owner:'trade',grain:'publisher-listed archive filename month',
  key:'YYYY-MM',operator:'distinct',unit:'months',tier:'reviewed-upstream receipts + checked publisher inventory',
  filter:'fixed source inventory; company, evidence and geographic filters do not apply',
  dateRole:'archive filename month and inventory retrieval vintage',unknown:'unknown receipt is never zero activity',
  additive:'nonadditive across vintages'} as const;

type Publisher=typeof publisherArchiveInventory;
type Pinned=typeof shipmentArchiveCurrent;
export function reconcileArchiveMetric(publisher:Publisher,pinned:Pinned){
  const counts=pinned.counts;
  const unique=new Set(pinned.months.map(m=>m.month));
  const reported=pinned.months.filter(m=>m.status==='upstream_zip_and_members').length;
  const unknown=[...new Set(publisher.noPinnedWholeZipReceipt)].sort();
  const missingInPinned=pinned.months.filter(m=>m.status!=='upstream_zip_and_members').map(m=>m.month);
  const expectedUnknown=[...new Set([...missingInPinned,...publisher.newlyListed])].sort();
  if(unique.size!==pinned.months.length||unique.size!==counts.listedMonths||
    reported!==counts.upstreamWholeZipMonths||reported!==publisher.pinnedWholeZipCount||
    publisher.listedCount!==counts.listedMonths+publisher.newlyListed.length||
    unknown.length!==publisher.noPinnedWholeZipReceipt.length||
    unknown.length!==publisher.listedCount-reported||
    expectedUnknown.join('|')!==unknown.join('|')||
    publisher.newlyListed.some(m=>unique.has(m))||
    missingInPinned.length!==counts.unknownMonths){
    throw Error('Archive coverage metric inventories do not reconcile');
  }
  return {definition:archiveMetricDefinition, current:{listedMonths:publisher.listedCount,receiptMonths:reported,
      unknownMonths:unknown,reviewedOn:publisher.reviewedOn,latestMonth:publisher.latest,newlyListed:[...publisher.newlyListed],
      sourceUrl:publisher.sourceUrl,sourceSha256:publisher.sourceSha256},
    pinned:{listedMonths:counts.listedMonths,receiptMonths:reported,unknownMonths:[...pinned.unknownMonths],
      reportedAsOf:pinned.upstream.reportedAsOf,commit:pinned.upstream.commit},
    independentReplay:'not-replayed' as const, independentLineCount:null};
}
export const archiveCoverageMetric=reconcileArchiveMetric(publisherArchiveInventory,shipmentArchiveCurrent);
