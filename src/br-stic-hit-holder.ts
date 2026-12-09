import type {Route} from './model.ts';
import proof from '../lanes/d-j-br-stic-hit-holder-20261209/receipt.json' with {type:'json'};
const clean=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[®™]/g,'').replace(/\s+/g,' ').trim();
const aliases=new Set([proof.id,proof.process,proof.nameAsShown,'STic Expert HIT 5','STic Expert HIT 20',...proof.packs.map(r=>r.ref)].map(clean));
export function selectBrazilSticHitHolder(route:Route){
  if(route.record||(route.page!=='products'&&route.page!=='regulation')||(route.jurisdiction&&route.jurisdiction!=='BR'))return null;
  // An exact scoped identifier, not a generic HIT query or another holder match.
  return aliases.has(clean(route.q))?proof:null;
}
