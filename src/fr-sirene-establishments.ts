import local from '../lanes/c-b-i-fr-sirene-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function frSireneEvidenceMode(route:Route){
  if(route.page!=='organization'||route.record)return 'none';
  if(route.jurisdiction==='FR')return 'support';
  return route.jurisdiction===''?'entry':'none';
}

export type FrSireneCapture=typeof local.sources.captures[number];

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
  const rows=establishments.flatMap(row=>{
    if(row.siren!==legalUnit.siren||row.registryType!=='secondary_establishment'||(!commonMatch&&!has([row.siret,row.nic,row.registryMunicipalityLabel,
       row.registryCreationDate,row.activityCode.naf2008,row.activityCode.naf2025,'secondary establishment'])))return [];
    const source=sourceOf(row.siret);
    return source?[{row,source}]:[];
  });
  return {legalUnit,unitSource,rows,sources,naf2025EditionFrom};
}
