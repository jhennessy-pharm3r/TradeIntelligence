import type {Route} from './model.ts';
import rec from '../lanes/us-quantra-obstetric-registry-20261209/receipt.json' with {type:'json'};

const key=(s:string)=>s.trim().toLowerCase().normalize('NFKC').replace(/\s+/g,' ');
const topics=new Set(['qstat','quantra qstat','qstat obstetric','qstat obstetrics','quantra qstat obstetric','quantra qstat obstetrics']);
export function selectQStatObstetricRegistries(route:Route){
  if(route.record||(route.page!=='products'&&route.page!=='regulation')||(route.jurisdiction&&route.jurisdiction!=='US'))return [];
  const q=key(route.q);
  return rec.rows.filter(r=>topics.has(q)||q===key(r.key)||q===key(r.protocol));
}
