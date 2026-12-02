import data from './fr-statistical-geocodes.runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function frStatisticalGeocodes(route:Route){
  if(route.page!=='organization'||route.jurisdiction!=='FR'||route.record)return;
  const q=route.q.trim();
  const observations=q?data.observations.filter(row=>row.siret===q):data.observations;
  return {source:data.source,audit:data.audit,observations,
    municipal:observations.some(row=>row.siret===data.municipalReference.siret&&
      row.communeCode===data.municipalReference.municipalityCode)?data.municipalReference:undefined};
}
