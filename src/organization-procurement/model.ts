import data from './projection.json' with {type:'json'};
import administrative from './administrative-projection.json' with {type:'json'};
import {parseRoute,type Route} from '../model.ts';

export const procurementParam='at-org-procurement';
const caseGrains={
  'approved-order-line':'order-evidence-only',
  'consultation-publication':'listing-process-only',
  'decision-announcement':'listing-process-only',
  'public-award-signature':'contract-award-evidence-only',
  'third-party-award-conclusion':'excluded-from-stago-link',
  'tender-intent-publication':'tender-intent-only',
} as const;
export type ProcurementEvent=keyof typeof caseGrains;
type RawObservation=(typeof data.rows)[number];
export type ProcurementObservation=RawObservation&
  {[K in ProcurementEvent]:{eventKey:K;group:(typeof caseGrains)[K]}}[ProcurementEvent];
function isReviewedGrain(row:RawObservation):row is ProcurementObservation {
  return Object.hasOwn(caseGrains,row.eventKey)&&caseGrains[row.eventKey as ProcurementEvent]===row.group&&
    (row.eventKey==='tender-intent-publication')===(row.intent!==undefined);
}
export const procurementObservations:readonly ProcurementObservation[]=data.rows.filter(isReviewedGrain);

const normalize=(value:string)=>value.trim().normalize('NFKC').toLowerCase();

type ProcurementAdministrativeRecord={
  jurisdiction:string;sourceCode:string;attribution:string;licence:string;
  record:{contractIdAsFiled:string;buyerIdAsFiled:string;holderPosition1SiretAsFiled:string;
    holderIdentifierTypeAsFiled:string;noticeReceiptDateAsFiled:string;essentialDataPublicationDateAsFiled:string};
};
const administrativeRecords:readonly ProcurementAdministrativeRecord[]=administrative;

export function procurementAdministrativeRecords(route:Route){
  if(route.page!=='organization'||route.record)return [];
  const query=normalize(route.q);
  return administrativeRecords.filter(r=>{
    if(route.jurisdiction&&route.jurisdiction!==r.jurisdiction)return false;
    return query===normalize(r.sourceCode+' '+r.record.contractIdAsFiled)||
      (!query&&route.jurisdiction===r.jurisdiction);
  });
}

export function procurementRows(route:Route) {
  if(route.page!=='organization'||route.record) return [];
  const query=normalize(route.q);
  return procurementObservations.filter(r=>{
    if(route.jurisdiction&&route.jurisdiction!==r.jurisdiction)return false;
    if(!query)return true;
    // Notice data is not a generic identifier lookup. Require explicit source
    // qualification or the exact filed name, not identifier / name fragments.
    if(r.group==='tender-intent-only')return r.intent!==undefined&&
      [r.title,`TED ${r.intent.publicationNumber}`,...r.participants.map(p=>p.label)].some(x=>normalize(x)===query);
    return [r.title,r.jurisdiction,r.date,r.locator,r.publisher,...r.participants.flatMap(x=>[x.label,x.role,x.nativePartyKey??''])]
      .some(x=>normalize(x).includes(query));
  });
}

export function procurementSelection(hash:string,rows:readonly ProcurementObservation[]) {
  const keys=new URLSearchParams(hash.split('?',2)[1]).getAll(procurementParam);
  return keys.length===1?rows.find(r=>r.eventKey===keys[0]):undefined;
}

export function procurementHref(hash:string,key?:string) {
  const [base,query]=hash.split('?',2);
  const current=parseRoute(hash);
  if(current.page!=='organization'||current.record)return hash;
  const params=new URLSearchParams(query);
  params.delete(procurementParam);
  if(key&&procurementRows(current).some(r=>r.eventKey===key))params.set(procurementParam,key);
  return base+(params.size?'?'+params.toString():'');
}
