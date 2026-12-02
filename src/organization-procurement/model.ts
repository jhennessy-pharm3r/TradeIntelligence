import data from './projection.json' with {type:'json'};
import {parseRoute,type Route} from '../model.ts';

export const procurementParam='at-org-procurement';
const caseGrains={
  'approved-order-line':'order-evidence-only',
  'consultation-publication':'listing-process-only',
  'decision-announcement':'listing-process-only',
  'public-award-signature':'contract-award-evidence-only',
  'third-party-award-conclusion':'excluded-from-stago-link',
} as const;
export type ProcurementEvent=keyof typeof caseGrains;
type RawObservation=(typeof data.rows)[number];
export type ProcurementObservation=Omit<RawObservation,'eventKey'|'group'>&
  {[K in ProcurementEvent]:{eventKey:K;group:(typeof caseGrains)[K]}}[ProcurementEvent];
function isReviewedGrain(row:RawObservation):row is ProcurementObservation {
  return Object.hasOwn(caseGrains,row.eventKey)&&caseGrains[row.eventKey as ProcurementEvent]===row.group;
}
export const procurementObservations:readonly ProcurementObservation[]=data.rows.filter(isReviewedGrain);

export function procurementRows(route:Route) {
  if(route.page!=='organization'||route.record) return [];
  const query=route.q.trim().normalize('NFKC').toLowerCase();
  return procurementObservations.filter(r=>(!route.jurisdiction||route.jurisdiction===r.jurisdiction)&&
    (!query||[r.title,r.jurisdiction,r.date,r.locator,r.publisher,...r.participants.flatMap(x=>[x.label,x.role,x.nativePartyKey??''])]
      .some(x=>x.normalize('NFKC').toLowerCase().includes(query))));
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
