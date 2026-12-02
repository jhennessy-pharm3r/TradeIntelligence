import local from '../lanes/c-b-i-fr-sirene-reader/runtime.json' with {type:'json'};
import extra from './fr-sirene-seat-secondary.runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function frSireneEvidenceMode(route:Route){
  if(route.page!=='organization'||route.record)return 'none';
  if(route.jurisdiction==='FR')return 'support';
  return route.jurisdiction===''?'entry':'none';
}

export type FrSireneCapture={queryKey:string;url:string;sourceLocator:string;sha256:string;
  indexedAuditPage?:string;bytes?:number;capturedOnUtc?:string};
type Row={siret:string;nic:string;siren:string;registryType:string;registryMunicipalityLabel:string;registryCreationDate:string;
  activityCode?:{naf2008:string;naf2025:string}};
const frRegisterTypes={registered_seat:'Registered seat',secondary_establishment:'Secondary establishment'} as const;
export const frRegisterTypeLabel=(key:string)=>Object.hasOwn(frRegisterTypes,key)?frRegisterTypes[key as keyof typeof frRegisterTypes]:'';

export function frSireneEvidence(route:Route){
  if(frSireneEvidenceMode(route)!=='support')return;
  const q=route.q.trim().toLowerCase();
  const has=(values:readonly string[])=>values.some(v=>v.toLowerCase().includes(q));
  const {legalUnit,establishments,sources,naf2025EditionFrom}=local;
  const sourceOf=(key:string)=>{
    const candidates=sources.captures.filter(s=>s.queryKey===key);
    return candidates.length===1?candidates[0]:undefined;
  };
  const unitSource=sourceOf(legalUnit.siren);
  if(!unitSource)return;
  const commonMatch=!q||has([legalUnit.siren,legalUnit.legalName,legalUnit.legalFormCode,'SAS','Sirene']);
  const entries:{row:Row;source:FrSireneCapture}[]=establishments.flatMap(row=>{
    const source=sourceOf(row.siret);
    return source&&row.registryType==='secondary_establishment'?[{row,source}]:[];
  });
  // The new nested records themselves report the same legal unit and exact name.
  for(const entry of extra){
    if(entry.row.siren===legalUnit.siren&&entry.row.legalNameAsFiled===legalUnit.legalName&&
       !entries.some(x=>x.row.siret===entry.row.siret)&&entry.row.siret===entry.source.queryKey)entries.push(entry);
  }
  const rows=entries.filter(({row})=>{
    const label=frRegisterTypeLabel(row.registryType);
    return row.siren===legalUnit.siren&&!!label&&(commonMatch||has([row.siret,row.nic,row.registryMunicipalityLabel,
      row.registryCreationDate,label,...(row.activityCode?[row.activityCode.naf2008,row.activityCode.naf2025]:[])]));
  });
  return {legalUnit,unitSource,rows,sources,naf2025EditionFrom};
}
