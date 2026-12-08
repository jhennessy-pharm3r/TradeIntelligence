import local from '../lanes/d-j-i-brazil-reader/runtime.json' with {type:'json'};
import tcoag from '../lanes/d-j-br-anvisa-tcoag-equipment/receipt.json' with {type:'json'};
import holder from '../lanes/d-j-br-anvisa-holder-equipment/receipt.json' with {type:'json'};
import type {Route} from './model.ts';

export function brazilEquipmentMode(route:Route){
  if(route.page!=='products'||route.record)return 'none';
  if(route.jurisdiction==='BR')return 'supporting';
  return route.jurisdiction===''?'entry':'none';
}

type BrazilPin=keyof typeof local.sourcePins;
export function brazilSourcePin(source:BrazilPin){return local.sourcePins[source];}

type BaseEquipmentRow=typeof local.registrationRows[number];
export type BrazilEquipmentRow=BaseEquipmentRow&{csvCaptureDate:string;snapshot:'earlier'|'tcoag'|'holder'};
const rows:BrazilEquipmentRow[]=[
  ...local.registrationRows.map(r=>({...r,csvCaptureDate:local.csvRetrievedUtc.slice(0,10),snapshot:'earlier' as const})),
  ...tcoag.registrationRows.map(r=>({...r,csvCaptureDate:tcoag.retrievedOnUtc,snapshot:'tcoag' as const})),
  ...holder.registrationRows.map(r=>({...r,csvCaptureDate:holder.retrievedOnUtc,snapshot:'holder' as const})),
];

export function brazilEquipmentEvidence(route:Route){
  if(brazilEquipmentMode(route)!=='supporting')return;
  const q=route.q.trim().toLowerCase();
  const {registrationRows:_,controls,...metadata}=local;
  return {
    ...metadata,
    tcoagSnapshot:tcoag,
    holderSnapshot:holder,
    rows:rows.filter(row=>!q||[
      row.registrationNumberAsShown,row.commercialLabelAsShown,row.technicalLabelAsShown,
      row.registrationHolderAsShown,row.legalManufacturerAsShown,row.legalManufacturerCountryAsShown,
      row.registrationPublicationDateAsShown,row.registrationPublicationDate,
    ].some(value=>value.toLowerCase().includes(q))),
    // File-wide literal controls are not ordinary substring results or model lookups.
    controls:controls.filter(control=>!q||control.literal.toLowerCase()===q),
  };
}
