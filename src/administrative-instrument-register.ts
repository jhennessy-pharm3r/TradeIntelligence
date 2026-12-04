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

export function administrativeRegisterView(register:AdministrativeInstrumentRegister,route:Route,explicitJurisdiction=route.jurisdiction){
  if(route.page!=='products'||route.record)return {mode:'none'} as const;
  if(route.jurisdiction==='')return {mode:'entry'} as const;
  if(route.jurisdiction!==register.jurisdiction)return {mode:'none'} as const;
  const q=route.q.trim().toLowerCase();
  // A bare RDM number can select only within the intentionally scoped Italy register.
  // It never replaces the type/identifier key or merges records across RDM types.
  const exactRdm=register.jurisdiction==='IT'&&explicitJurisdiction==='IT'&&/^\d{7}$/.test(q);
  return {mode:'supporting',rows:register.records.filter(row=>!q||row.registerKey===q||
    (exactRdm&&row.identifierAsFiled===q)||
    row.labelAsFiled.toLowerCase().includes(q)||row.partyAsFiled.toLowerCase().includes(q))} as const;
}
