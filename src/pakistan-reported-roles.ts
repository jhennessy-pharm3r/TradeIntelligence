import local from '../lanes/b-h-i-pakistan-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function pakistanEvidenceMode(route:Route){
  if(route.page!=='organization'||route.record)return 'none';
  if(route.jurisdiction==='PK')return 'supporting';
  return route.jurisdiction===''?'entry':'none';
}

export type PakistanCuinComparison=typeof local.comparison;

function contains(q:string, values:readonly string[]){
  return !q||values.some(v=>v.toLowerCase().includes(q));
}

export function pakistanSupportingEvidence(route:Route){
  if(pakistanEvidenceMode(route)!=='supporting')return;
  const q=route.q.trim().toLowerCase();
  const drap=local.drap.observations.flatMap(row=>{
    if(!contains(q,['DRAP','Drug Regulatory Authority of Pakistan','Medical Device Board',
      row.meeting_date,row.importer_label_as_reported,row.reported_establishment_key,
      row.legal_manufacturer_label_as_reported,row.manufacturing_site_label_as_reported,row.site_city_as_reported]))return [];
    const sources=local.drap.sources.filter(s=>s.meeting===row.meeting&&s.meeting_date===row.meeting_date&&
      s.row_page===row.page&&s.agenda_item===row.agenda_item);
    return sources.length===1?[{row,source:sources[0],retrievedOn:local.drap.retrievedOn}]:[];
  });
  const cuin=local.comparison;
  const comparison=contains(q,['CUIN','SECP','Securities and Exchange Commission of Pakistan',
    cuin.archive.cuin_as_shown,cuin.selfReport.cuin_as_shown,cuin.archive.name_as_shown,cuin.selfReport.name_as_shown,
    cuin.archive.auditor_appointment_date_as_shown,cuin.selfReport.incorporation_date_as_self_reported])?cuin:undefined;
  return {drap,comparison};
}
