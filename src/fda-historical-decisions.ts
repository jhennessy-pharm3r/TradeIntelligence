import ggn from '../lanes/d-i-fda-ggn-reader/runtime.json' with {type:'json'};
import additional from '../lanes/d-i-fda-other-510k-reader/runtime.json' with {type:'json'};
import individual from '../lanes/d-i-fda-archive-exact-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

type Row=typeof ggn.decisions[number];
type PackageCommon=Omit<typeof ggn,'decisions'>;
export type HistoricalDecision=Omit<Row,'source'> & {source:Row['source']|null};
type Archived=typeof additional;

export function reconcileHistoricalDecisions(primary:typeof ggn,archiveOnly:Archived):HistoricalDecision[]|undefined{
  if(primary.archive.sha256!==archiveOnly.archiveSha256||primary.decisions.length!==3||archiveOnly.decisions.length!==23)return;
  const rows:HistoricalDecision[]=[
    ...primary.decisions,
    ...archiveOnly.decisions.map(r=>({
      kNumber:r.kNumber,applicantAsFiled:r.applicant,deviceNameAsFiled:r.deviceName,decisionDate:r.decisionDate,
      decisionCode:r.decisionCode,submissionType:r.submissionType,productCode:r.productCode,
      archiveRecordNumber:r.recordNumber,source:null,
    })),
  ];
  if(new Set(rows.map(r=>r.kNumber)).size!==rows.length||
     new Set(rows.map(r=>r.archiveRecordNumber)).size!==rows.length||
     rows.some(r=>!/^K[0-9]{6}$/.test(r.kNumber)||(r.source?r.productCode!=='GGN':['GGN','JPA'].includes(r.productCode))))return;
  return rows;
}

const all=reconcileHistoricalDecisions(ggn,additional);
const exactIndividualIds=new Set(additional.decisions.map(r=>r.kNumber));
const verifiedIndividualPages=new Map(individual.map(row=>[row.kNumber,row.sha256]));
const individualProjectionValid=individual.length===exactIndividualIds.size&&verifiedIndividualPages.size===exactIndividualIds.size&&
  individual.every(v=>exactIndividualIds.has(v.kNumber)&&/^[a-f0-9]{64}$/.test(v.sha256));
export function fdaVerifiedIndividualPage(row:HistoricalDecision){
  if(row.source)return row.source;
  const sha256=individualProjectionValid?verifiedIndividualPages.get(row.kNumber):undefined;
  return sha256?{sha256,url:'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID='+row.kNumber}:undefined;
}
export const fdaHasVerifiedIndividualArchivePages=individualProjectionValid;

const provenance:PackageCommon={
  publisher:ggn.publisher,capturedOn:ggn.capturedOn,archive:ggn.archive,
};

export function fdaHistoricalMode(route:Route){
  if(route.page!=='products'||route.record)return 'none';
  if(route.jurisdiction==='US')return 'support';
  return route.jurisdiction===''?'entry':'none';
}

export function fdaHistoricalEvidence(route:Route){
  if(fdaHistoricalMode(route)!=='support'||!all)return;
  const q=route.q.trim().toLowerCase();
  const rows=all.filter(r=>!q||[r.kNumber,r.applicantAsFiled,r.deviceNameAsFiled,r.decisionDate,
    r.decisionCode,r.submissionType,r.productCode,'Substantially Equivalent']
    .some(field=>field.toLowerCase().includes(q)));
  return {...provenance,rows};
}
