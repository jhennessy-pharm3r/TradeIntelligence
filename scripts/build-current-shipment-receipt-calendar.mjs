import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const file=(path)=>new URL('../'+path,import.meta.url);
const source=file('lanes/g-current-archive-receipt-reconciliation/receipt.json');
const historical=file('lanes/g-trade-coverage-batch/shipment-receipt-runtime.json');
const output=file('lanes/g-current-archive-receipt-reconciliation/calendar.runtime.json');
const sourceSha='efc6dfaadf29ad753f051f380470f04d9044dcda13ce03e9ca216089b9dfd8ca';
const historicalSha='2d39f17eea01b56bad0447db2d9cc80814e82594345a3c17b22d7c43bda2c85c';
const requireReceipt=(condition,detail)=>{if(!condition)throw new Error('Current shipment receipt rejected: '+detail);};
const digest=(x)=>typeof x==='string'&&/^[a-f\d]{64}$/.test(x);
const number=(x)=>Number.isSafeInteger(x)&&x>=0;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const expectedMonths=Array.from({length:130},(_,i)=>2016+Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0'));
const expectedUnknown=['2021-07','2025-03'];
const expectedOverlap=['2024-10','2024-11'];
const key='data/stago/historical/coverage.json';

export function projectCurrentShipmentArchive(input,prior){
  const {schema,upstream,summary,months,overlap}=input;
  requireReceipt(schema==='tradeintelligence.upstream-fda-archive-receipt-v2'&&
    upstream.repository==='https://github.com/jhennessy-pharm3r/ImportDemo'&&upstream.reportedAsOf==='2026-12-02'&&
    upstream.commit==='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b'&&upstream.priorCommit===prior.upstream.commit,'source identity');
  const inputObject=upstream.objects.filter(o=>o.path===key&&o.commit===upstream.commit);
  const priorObject=upstream.objects.filter(o=>o.path===key&&o.commit===prior.upstream.commit);
  requireReceipt(inputObject.length===1&&digest(inputObject[0].sha256)&&priorObject.length===1&&
    priorObject[0].sha256===prior.upstream.sha256&&prior.upstream.repo===upstream.repository&&prior.upstream.path===key&&
    prior.upstream.reportedAsOf==='2026-12-01','coverage objects');
  requireReceipt(Array.isArray(months)&&same(months.map(m=>m.month),expectedMonths),'130 ordered distinct months');
  const unknown=[], hashes=new Set(), totals={members:0,scanned:0,fei:0,name:0};
  const rows=months.map(row=>{
    const {month,archive,counts}=row;
    requireReceipt(row.independentOriginalState==='not_replayed'&&row.independentObservedRows===null,'independent replay state');
    if(row.upstreamReceiptState==='unknown'){
      requireReceipt(archive===null&&counts===null,'unknown must not contain numbers');
      unknown.push(month);
      return {month,status:'unknown',memberReceipts:null};
    }
    requireReceipt(row.upstreamReceiptState==='upstream_hash_reported'&&archive&&counts&&
      digest(archive.sha256ReportedByUpstream)&&!hashes.has(archive.sha256ReportedByUpstream)&&
      number(archive.memberReceipts)&&archive.memberReceipts>0&&number(archive.bytesReportedByUpstream)&&archive.bytesReportedByUpstream>0&&
      Object.values(counts).every(number)&&counts.scannedRows===counts.acceptedRows+counts.rejectedRows&&
      counts.acceptedRows===counts.unmatchedRows+counts.manufacturerFeiSelectedLines+counts.manufacturerNameReviewLines,
      'archive receipt/count shape');
    hashes.add(archive.sha256ReportedByUpstream);
    totals.members+=archive.memberReceipts;
    totals.scanned+=counts.scannedRows;
    totals.fei+=counts.manufacturerFeiSelectedLines;
    totals.name+=counts.manufacturerNameReviewLines;
    return {month,status:'upstream_zip_and_members',memberReceipts:archive.memberReceipts};
  });
  requireReceipt(hashes.size===128&&same(unknown,expectedUnknown)&&summary.listedMonths===rows.length&&
    hashes.size===summary.upstreamFullZipHashMonths&&summary.unknownMonths===unknown.length&&
    summary.upstreamMemberReceipts===totals.members&&
    summary.upstreamArchiveScopedScannedRows===totals.scanned&&
    summary.upstreamArchiveScopedManufacturerFeiSelectedLines===totals.fei&&
    summary.upstreamArchiveScopedManufacturerNameReviewLines===totals.name&&
    summary.independentFDAOriginalMonthsReplayed===0&&summary.independentFDALineAdmissions===0,'calendar summary drift');
  requireReceipt(same(overlap.months,expectedOverlap)&&overlap.months.every(m=>rows.some(r=>r.month===m&&r.status==='upstream_zip_and_members'))&&
    digest(overlap.compressedSha256)&&digest(overlap.uncompressedSha256)&&
    same([overlap.upstreamRowsScannedPerOccurrence,overlap.upstreamManufacturerFeiLinesPerOccurrence,
      overlap.upstreamNameReviewLinesPerOccurrence],[1351782,35,0])&&
    summary.distinctUpstreamCompressedDigests===totals.members-1&&summary.distinctUpstreamUncompressedDigests===totals.members-1,
    'repeated payload no longer reconciles');
  requireReceipt(same(Object.values(prior.counts),[130,67,66,1,291,63,0])&&
    summary.newReceiptMonthsSincePrior===61&&summary.priorPeriodUpgradedFromMemberOnly==='2026-10','historical comparator drift');
  return {schemaVersion:2,scope:'importdemo_upstream_archive_receipt_only',
    upstream:{repo:upstream.repository,commit:upstream.commit,path:key,sha256:inputObject[0].sha256,reportedAsOf:upstream.reportedAsOf},
    counts:{listedMonths:rows.length,upstreamWholeZipMonths:hashes.size,upstreamMemberReceipts:totals.members,
      distinctUpstreamMemberPayloads:summary.distinctUpstreamUncompressedDigests,unknownMonths:unknown.length,
      independentlyReplayedShipmentMonths:0,independentlyAdmittedShipmentLines:0},
    archiveScopedCounts:{scannedRows:totals.scanned,manufacturerFeiSelectedLines:totals.fei,manufacturerNameReviewLines:totals.name},
    unknownMonths:unknown,overlappingPayloadMonths:[...overlap.months],
    historical:{upstream:{...prior.upstream},counts:{...prior.counts},upgradedMonth:summary.priorPeriodUpgradedFromMemberOnly},
    months:rows};
}

function pinned(file,hash){
  const bytes=readFileSync(file);
  requireReceipt(createHash('sha256').update(bytes).digest('hex')===hash,'unreviewed source digest');
  return JSON.parse(bytes);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const materialized=JSON.stringify(projectCurrentShipmentArchive(pinned(source,sourceSha),pinned(historical,historicalSha)),null,2)+'\n';
  if(process.argv.includes('--check')){
    requireReceipt(readFileSync(output,'utf8')===materialized,'runtime projection drift');
  }else writeFileSync(output,materialized);
}
