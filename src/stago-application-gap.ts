import {routeHref,type Route} from './model.ts';
import source from './stago-application-gap.runtime.json' with {type:'json'};
import directory from './stago-listing-directory.runtime.json' with {type:'json'};

type GapRow=(typeof source.rows)[number];
const excluded=new Set(['registration-index-0301','registration-index-0369']);
const listings=new Map(directory.rows.map(row=>[row.id,row]));
const archives:Record<string,(typeof source.archives)[keyof typeof source.archives]>=source.archives;

// Fail closed on stale directory or malformed projection. This is a reference
// edge, never a claim of current holder, product equivalence, or manufacture.
const valid=source.schemaVersion===1&&directory.upstream.commit===source.directoryCommit&&
  directory.upstream.sourceDate===source.directoryDate&&directory.counts.distinctCombinations===386&&
  source.rows.length===93&&new Set(source.rows.map(r=>r.application)).size===93&&
  source.rows.flatMap(r=>r.listingIds).length===211&&new Set(source.rows.flatMap(r=>r.listingIds)).size===211&&
  source.rows.every(r=>{
    const a=archives[r.archivePartition];
    return !!a&&/^K\d{6}$/.test(r.application)&&/^[A-Z0-9]{3}$/.test(r.productCode)&&
      /^\d{4}-\d{2}-\d{2}$/.test(r.decisionDate)&&!!r.applicant&&!!r.deviceName&&
      ['SESE','SESK'].includes(r.decisionCode)&&a.url==='https://www.accessdata.fda.gov/premarket/ftparea/'+r.archivePartition+'.zip'&&
      a.member===r.archivePartition+'.txt'&&/^[a-f0-9]{64}$/.test(a.sha256)&&
      Number.isInteger(r.recordNumber)&&r.recordNumber>=2&&r.recordNumber<=a.scannedLogicalRows+1&&
      r.listingIds.length>0&&r.listingIds.every(id=>{
        const l=listings.get(id);return !!l&&!excluded.has(id)&&l.application===r.application&&l.code===r.productCode;
      });
  });
const available=valid?source.rows:[] as GapRow[];
export const recoveredApplicationCount=available.length;
export const recoveredApplicationLinkCount=available.reduce((n,r)=>n+r.listingIds.length,0);
export function recoveredApplicationHref(key:string){
  return routeHref({page:'products',q:key,jurisdiction:'US',record:''});
}
export function selectRecoveredApplications(route:Route){
  if(route.page!=='products'||route.record||(route.jurisdiction&&route.jurisdiction!=='US'))return [];
  const q=route.q.trim().toLowerCase();
  return available.filter(r=>{
    if(/^k\d{6}$/.test(q))return r.application.toLowerCase()===q;
    const fields=[r.application,r.deviceName,r.applicant,r.productCode,r.decisionDate,r.decisionCode,r.submissionType,
      ...r.listingIds.flatMap(id=>{const l=listings.get(id)!;return [l.label,l.establishment,l.fei];})];
    return !q||fields.some(v=>v.toLowerCase().includes(q));
  }).map(row=>({row,archive:archives[row.archivePartition],listings:row.listingIds.map(id=>listings.get(id)!)}));
}
export function recoveredApplicationForListing(id:string){
  return available.find(r=>r.listingIds.includes(id));
}

// The exact stable listing row is selected by the existing directory table search,
// with the application retained as the page scope. Facility evidence is separate.
export function recoveredListingHref(id:string){
  const row=recoveredApplicationForListing(id);
  return row?recoveredApplicationHref(row.application)+'&at-stago-registration-directory-search='+encodeURIComponent(id):undefined;
}
