import witness from '../lanes/g-publisher-archive-inventory/receipt.json' with {type:'json'};
import {shipmentArchiveCurrent} from './shipment-archive-current.ts';

const expectedMonths=Array.from({length:131},(_,i)=>String(2016+Math.floor(i/12))+'-'+String(i%12+1).padStart(2,'0'));
const expectedUnknown=['2021-07','2025-03','2026-11'];
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const require=(ok:unknown,why:string)=>{if(!ok)throw Error(why);};
export type PinnedArchiveMonth={month:string;status:string};
export function reconcilePublisherInventory(pinned:readonly PinnedArchiveMonth[],source:typeof witness){
 require(source.schema==='fda-publisher-archive-inventory.v1'&&source.sourceUrl==='https://datadashboard.fda.gov/content/sdata/shipment-data.json'
  &&source.retrievedAt==='2026-12-03T14:09:32.341422+00:00'&&source.httpStatus===200&&source.sourceBytes===29480
  &&source.sourceSha256==='d564a560b0c677bccf7381396155d6bf7ed73618d6d8d2eb51618a98b5928a68'
  &&source.upstreamCommit==='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b'
  &&source.acquisition.run==='https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47123440725'
  &&source.acquisition.head==='4de4612bca96514f8c199e8eedb425c476e3581c'
  &&source.acquisition.artifactId===15731219229
  &&source.acquisition.artifactZipSha256==='7caf90c1845d8765e76795bc217afaf3d74197ccc5689b8ec1119553b570496c'
  &&source.acquisition.inventoryStatus==='checked'&&source.acquisition.overallRunStatus==='failure',
  'Publisher inventory receipt mismatch');
 require(same(source.listedMonths,expectedMonths)&&same(pinned.map(r=>r.month),expectedMonths.slice(0,-1)),'Publisher and pinned month inventory mismatch');
 const pinnedMap=new Map(pinned.map(r=>[r.month,r.status]));
 const added=source.listedMonths.filter(m=>!pinnedMap.has(m));
 const missing=pinned.filter(r=>!source.listedMonths.includes(r.month)).map(r=>r.month);
 const noHash=source.listedMonths.filter(m=>pinnedMap.get(m)!=='upstream_zip_and_members');
 require(same(added,source.newlyListed)&&same(added,['2026-11'])&&same(missing,source.notListedFromPinned)
  &&missing.length===0&&same(noHash,source.noPinnedWholeZipReceipt)&&same(noHash,expectedUnknown)
  &&pinned.filter(r=>r.status==='upstream_zip_and_members').length===128,
  'Publisher and pinned archive coverage mismatch');
 return {listedCount:source.listedMonths.length,pinnedWholeZipCount:source.listedMonths.length-noHash.length,
   noPinnedWholeZipReceipt:noHash,newlyListed:added,latest:source.listedMonths.at(-1)!,
   reviewedOn:source.retrievedAt.slice(0,10),sourceUrl:source.sourceUrl,sourceSha256:source.sourceSha256,
   acquisitionRun:source.acquisition.run,scope:'Publisher availability only; not a new upstream receipt or independent FDA original replay.'};
}
export const publisherArchiveInventory=reconcilePublisherInventory(shipmentArchiveCurrent.months,witness);
