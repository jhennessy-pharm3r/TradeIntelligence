import bundle from '../lanes/j-i-uk-mhra-pard-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function mhraGuidanceMode(route:Route){
  if(route.page!=='regulation'||route.record||(route.jurisdiction!==''&&route.jurisdiction!=='GB'))return 'none';
  const q=route.q.trim().toLowerCase();
  const terms=['MHRA','Public Access Registration Database (PARD)','United Kingdom device register guidance',
    bundle.title,bundle.publisher,bundle.guidanceLastUpdatedDate,...bundle.observations];
  if(q&&!terms.some(t=>t.toLowerCase().includes(q)))return 'none';
  return route.jurisdiction==='GB'?'reference':'entry';
}

export function getMhraGuidance(route:Route){
  if(mhraGuidanceMode(route)==='reference')return bundle;
}
