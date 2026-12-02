import history from './fr-legal-history.runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export type FrenchLegalHistory=(typeof history)[number];
export type FrenchHistoryObservation=FrenchLegalHistory['timeline'][number];

const normalize=(value:string)=>value.trim().normalize('NFC').toUpperCase().replace(/\s+/g,' ');
const exactIdentifiers=(row:FrenchLegalHistory)=>{
  const entries=row.timeline.flatMap(o=>o.kind==='registered-seat-transfer'&&o.from&&o.to?[o.from.siret,o.to.siret]:[]);
  return {SIREN:[row.siren],SIRET:entries};
};

export function frenchLegalHistoryFor(route:Route){
  if(route.page!=='organization'||route.jurisdiction!=='FR'||route.record)return;
  const q=normalize(route.q);
  const qualifier=/^(SIREN|SIRET)[: ]+(.+)$/.exec(q);
  const rows=history.filter(row=>{
    if(!q)return true;
    const names=row.timeline.flatMap(o=>o.name?[normalize(o.name)]:[]);
    if(names.includes(q))return true;
    const keys=exactIdentifiers(row);
    const scheme=qualifier?.[1] as keyof typeof keys|undefined;
    const digits=(qualifier?.[2]??q).replaceAll(' ','');
    return /^\d+$/.test(digits)&&(scheme?keys[scheme]:[...keys.SIREN,...keys.SIRET]).includes(digits);
  });
  return {query:q,rows};
}
