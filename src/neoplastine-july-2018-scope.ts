import type {Route} from './model.ts';
import receipt from '../lanes/j-i-neoplastine-july-2018-20261211/receipt.json' with {type:'json'};
import fullEvent from '../lanes/j-i-neoplastine-fda-event-80826-20261211/receipt.json' with {type:'json'};
export const neoJuly2018=receipt;
export const neoUsEvent=fullEvent;
const plusTerms=new Set(['00667','sta neoplastine ci plus','sta neoplastine ci plus 10','neoplastine ci plus','neoplastine ci plus 10']);
const ciTerms=new Set(['00666','sta neoplastine ci','sta neoplastine ci 10','neoplastine ci','neoplastine ci 10']);
const normalize=(q:string)=>q.normalize('NFKD').replace(/\p{M}/gu,'').replace(/®/g,'').toLowerCase().trim().replace(/^sta\s*-\s*neoplastine/,'sta neoplastine').replace(/\s+/g,' ');
export function selectNeoJuly2018(route:Pick<Route,'page'|'record'|'q'|'jurisdiction'>){
 if(route.record||!['products','regulation'].includes(route.page))return null;
 const q=normalize(route.q),c=route.jurisdiction;
 const general=plusTerms.has(q),event=q==='80826';
 const canada=['','CA'].includes(c)&&(general||q==='ra-67412'||q==='252450');
 const us=['','US'].includes(c)&&(general||event||['z-2993-2018','03607450006674'].includes(q));
 const usCi=['','US'].includes(c)&&(ciTerms.has(q)||event||['z-2994-2018','03607450006667'].includes(q));
 const bothHostTerms=general||ciTerms.has(q)||['rc-18-0040','252450'].includes(q);
 const dk=['','DK'].includes(c)&&(bothHostTerms||q==='2018073096');
 const sg=['','SG'].includes(c)&&(bothHostTerms||q==='600:41/01-137/18/01_59');
 const denmark=dk&&q!=='600:41/01-137/18/01_59',singapore=sg&&q!=='2018073096';
 const worldwide=denmark||singapore;
 if(!(canada||us||usCi||worldwide))return null;
 return {canada,us,usCi,worldwide,denmark,singapore};
}
