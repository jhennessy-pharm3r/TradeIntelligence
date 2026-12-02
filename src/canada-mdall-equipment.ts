import local from '../lanes/d-j-i-canada-reader/runtime.json' with {type:'json'};
import instruments from '../lanes/d-j-i-canada-instruments-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function canadaEquipmentMode(route:Route){
  if(route.page!=='products'||route.record)return 'none';
  if(route.jurisdiction==='CA')return 'supporting';
  return route.jurisdiction===''?'entry':'none';
}

export function canadaEquipmentEvidence(route:Route){
  if(canadaEquipmentMode(route)!=='supporting')return;
  const q=route.q.trim().toLowerCase();
  // Slash input is the exact displayed licence/device pair, not a partial ID join.
  const pair=(d:{original_licence_no:number;device_id:number})=>q===`${d.original_licence_no}/${d.device_id}`;
  // No name expansions, joined identities or inferred no-match controls.
  const equipment=local.equipment.filter(({device:d,licence:l,identifiers})=>!q||(q.includes('/')?pair(d):[
    local.company.company_name,local.publisher,String(l.company_id),String(d.original_licence_no),String(d.device_id),
    l.licence_name,d.trade_name,d.first_licence_dt,d.end_date??'',
    ...identifiers.map(r=>r.device_identifier),
  ].some(value=>value.toLowerCase().includes(q))));
  const additionalEquipment=instruments.equipment.filter(({device:d,licence:l,filedCompanyId})=>!q||(q.includes('/')?pair(d):[
    local.publisher,instruments.companies.find(c=>c.company_id===filedCompanyId)?.company_name??'',
    String(l.company_id),String(d.original_licence_no),String(d.device_id),d.trade_name,
    d.first_licence_dt,d.end_date??''
  ].some(value=>value.toLowerCase().includes(q))));
  return {
    equipment,
    additionalEquipment,
    instrumentCompanies:instruments.companies,
    instrumentCapture:instruments.capturedOn,
    displayedTotal:equipment.length+additionalEquipment.length,
    reviewedSupportingTuples:local.equipment.length+instruments.equipment.length,
    controls:local.controls.filter(control=>!q||control.query.toLowerCase()===q),
    company:local.company,
    publisher:local.publisher,
    retrievedOn:local.retrievedOn,
    attribution:local.attribution,
    licenceUrl:local.licenceUrl,
  };
}

export type CanadaInstrumentRow=typeof instruments.equipment[number];
export type CanadaFiledCompany=typeof instruments.companies[number];
export function canadaInstrumentSourcePin(source:string){
  const pins=instruments.sourcePins as Readonly<Record<string,{url:string;sha256:string}>>;
  return Object.hasOwn(pins,source)?pins[source]:undefined;
}

export type CanadaEquipmentRow=typeof local.equipment[number];
export function canadaSourcePin(source:string){
  const pins=local.sourcePins as Readonly<Record<string,{url:string;sha256:string}>>;
  return Object.hasOwn(pins,source)?pins[source]:undefined;
}
