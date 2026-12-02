import scoped from '../lanes/f-i-cfr-807-39-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function getFdaRegistrationReference(route:Route){
  if(route.page!=='regulation'||route.record||(route.jurisdiction&&route.jurisdiction!=='US'))return;
  const q=route.q.trim().toLowerCase();
  if(q&&![scoped.citation,'Registration is not FDA approval',...scoped.observations]
    .some(term=>term.toLowerCase().includes(q)))return;
  return scoped;
}
