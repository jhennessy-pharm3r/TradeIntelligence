import local from '../lanes/d-j-i-canada-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function canadaEquipmentMode(route:Route){
  if(route.page!=='products'||route.record)return 'none';
  if(route.jurisdiction==='CA')return 'supporting';
  return route.jurisdiction===''?'entry':'none';
}

export function canadaEquipmentEvidence(route:Route){
  if(canadaEquipmentMode(route)!=='supporting')return;
  const q=route.q.trim().toLowerCase();
  // No name expansions, joined identities or inferred no-match controls.
  const equipment=local.equipment.filter(({device:d,licence:l,identifiers})=>!q||[
    local.company.company_name,local.publisher,String(l.company_id),String(d.original_licence_no),String(d.device_id),
    l.licence_name,d.trade_name,d.first_licence_dt,d.end_date??'',
    ...identifiers.map(r=>r.device_identifier),
  ].some(value=>value.toLowerCase().includes(q)));
  return {
    equipment,
    controls:local.controls.filter(control=>!q||control.query.toLowerCase()===q),
    company:local.company,
    publisher:local.publisher,
    retrievedOn:local.retrievedOn,
    attribution:local.attribution,
    licenceUrl:local.licenceUrl,
  };
}

export type CanadaEquipmentRow=typeof local.equipment[number];
export function canadaSourcePin(source:string){
  const pins=local.sourcePins as Readonly<Record<string,{url:string;sha256:string}>>;
  return Object.hasOwn(pins,source)?pins[source]:undefined;
}
