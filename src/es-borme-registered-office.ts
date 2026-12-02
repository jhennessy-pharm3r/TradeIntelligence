import local from '../lanes/b-c-j-es-borme-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function esBormeMode(route:Route){
  if(route.page!=='organization'||route.record)return 'none';
  if(route.jurisdiction===local.historicalObservation.jurisdiction)return 'support';
  return route.jurisdiction===''?'entry':'none';
}

export function esBormeEvidence(route:Route){
  if(esBormeMode(route)!=='support')return undefined;
  const q=route.q.trim().toLowerCase();
  const {registry,registrySheetAsFiled,legalNameAsFiled,historicalRegisteredOfficeAsCorrected}=local.historicalObservation;
  const terms=['Spain','Barcelona','registered office',local.publisher,registry,registrySheetAsFiled,legalNameAsFiled,
    historicalRegisteredOfficeAsCorrected,local.capturedOnUtc,...local.notices.flatMap(n=>[
      n.cve,n.noticeNumber,'I/A '+n.entryNumber,n.recordedOn,n.publishedOn])];
  return !q||terms.some(field=>field.toLowerCase().includes(q))?local:undefined;
}
