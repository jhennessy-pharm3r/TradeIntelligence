import type {Route} from './model.ts';

export type AdministrativeInstrumentRegister={
  jurisdiction:string;title:string;publisher:string;datasetTitle:string;datasetUrl:string;
  sourceReportDate:string;retrievedOn:string;
  identifierLabel:string;partyLabel:string;dateLabel:string;dateNote:string;scopeNote:string;limit:string;
  licenceLabel:string;licenceUrl:string;attribution:string;
  sources:{label:string;url:string;sha256:string;locator:string}[];
  records:{registerKey:string;identifierAsFiled:string;typeAsFiled:string;labelAsFiled:string;partyAsFiled:string;
           reportedDateAsFiled:string;reportedDate:string;locator:string}[];
};

export function administrativeRegisterView(register:AdministrativeInstrumentRegister,route:Route){
  if(route.page!=='products'||route.record)return {mode:'none'} as const;
  if(route.jurisdiction==='')return {mode:'entry'} as const;
  if(route.jurisdiction!==register.jurisdiction)return {mode:'none'} as const;
  const q=route.q.trim().toLowerCase();
  return {mode:'supporting',rows:register.records.filter(row=>!q||row.registerKey===q||
    row.labelAsFiled.toLowerCase().includes(q)||row.partyAsFiled.toLowerCase().includes(q))} as const;
}
