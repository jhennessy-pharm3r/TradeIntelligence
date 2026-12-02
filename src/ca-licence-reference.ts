import snapshot from '../lanes/j-f-ca-licence-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export const caLicenceReferenceTitle='Canadian device and establishment licence records';
const terms=new Set(['canada','health canada','canadian device licences','mdall','mdel',
  'medical devices active licence listing','medical device establishment licence','establishment licence',
  'medical devices regulations','sor/98-282',caLicenceReferenceTitle.toLowerCase()]);

export function caLicenceReferenceMode(route:Route){
  if(route.page!=='regulation'||route.record||(!['','CA'].includes(route.jurisdiction)))return 'none';
  const q=route.q.trim().toLowerCase();
  if(q&&!terms.has(q))return 'none';
  return route.jurisdiction==='CA'?'reference':'entry';
}

export function getCaLicenceReference(route:Route){
  if(caLicenceReferenceMode(route)==='reference')return snapshot;
}
