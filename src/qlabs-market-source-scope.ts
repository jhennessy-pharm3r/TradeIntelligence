import type {Route} from './model.ts';
import facts from '../lanes/d-j-qlabs-anz-my-20261209/receipt.json' with {type:'json'};

export const qLabsFacts=facts;
export const qLabsSourceJurisdictions=['AU','MY','NZ'] as const;
const keys=new Set(['QLABS','QLABS FIB','QLABS FIB TEST SYSTEM','IVDC6458323-151135']);
const clean=(s:string)=>s.trim().toUpperCase().replace(/®|™/g,'').normalize('NFKC').replace(/\s+/g,' ');

export function selectQLabsMarketScope(route:Route){
 if(route.record||(route.page!=='products'&&route.page!=='regulation'))return;
 if(route.jurisdiction&&!qLabsSourceJurisdictions.some(c=>c===route.jurisdiction))return;
 const q=clean(route.q), generic=keys.has(q);
 const code=facts.brochure.rows.find(r=>clean(r.ref)===q)?.ref;
 if(!generic&&!code)return;
 const myRows=facts.malaysia.rows.filter(r=>!code||r.ref===code);
 const showMy=(!route.jurisdiction||route.jurisdiction==='MY')&&(myRows.length>0||route.jurisdiction==='MY');
 const showBrochure=route.jurisdiction!=='MY'&&q!==facts.malaysia.id;
 if(!showMy&&!showBrochure)return;
 return {code,my:showMy?{...facts.malaysia,rows:myRows}:undefined,
  brochure:showBrochure?{...facts.brochure,rows:facts.brochure.rows.filter(r=>!code||r.ref===code)}:undefined};
}
