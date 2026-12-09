import type {Route} from './model.ts';
import audit from '../lanes/d-j-my-stic-hit-market-20261209/receipt.json' with {type:'json'};
export const sticHitMalaysiaCountry=audit.market;
const normalize=(s:string)=>s.normalize('NFKC').replace(/[®™]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
export function selectMalaysiaSticHit(route:Route){
  if(route.record||(route.page!=='products'&&route.page!=='regulation')||(route.jurisdiction&&route.jurisdiction!==audit.market))return [];
  const q=normalize(route.q);
  if(q==='stic expert hit'&&route.jurisdiction===audit.market)return audit.records;
  return audit.records.filter(r=>q===normalize(r.id)||r.rows.some(x=>x.ref&&(q===x.ref||q===normalize(x.name))));
}
