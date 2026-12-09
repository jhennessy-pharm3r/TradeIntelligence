import type {Route} from './model.ts';
import receipt from '../lanes/d-j-tcoag-my-record-scope-20261209/receipt.json' with {type:'json'};
const clean=(s:string)=>s.toUpperCase().trim().replace(/\s+/g,' ');
const generic=new Set(['TCOAG','DT100','DT100 COAGULATION ANALYZER','TRINICLOT','TRINICLOT APTT S','H02000']);
const old=receipt.historicSystem, current=receipt.laterFamily;
export function tcoagMalaysiaRouteFromUsLabel(route:Route,identity:{primaryDi:string;publicDeviceRecordKey:string;versionModelNumber:string}):Route|undefined{
 if(route.page!=='products'||route.jurisdiction!=='US'||route.record)return;
 const match=old.matches.find(r=>r.usPrimaryDi===identity.primaryDi&&r.usRecordKey===identity.publicDeviceRecordKey&&r.code===identity.versionModelNumber);
 if(match)return {...route,q:match.code,jurisdiction:'MY',record:''};
}
export function selectMalaysiaTcoagScope(route:Route){
 if(route.record||(route.page!=='products'&&route.page!=='regulation')||(route.jurisdiction&&route.jurisdiction!=='MY'))return;
 const q=clean(route.q);
 const showAll=(q===''&&route.jurisdiction==='MY')||generic.has(q);
 const code=/^T\d{4}$/.test(q)?q:undefined;
 const oldRows=code?old.matches.filter(r=>r.code===code):old.matches;
 const variants=current.variants.filter(r=>!code||r.code===code);
 const system=showAll||q===old.id||q==='UTAS MAJU SDN BHD'||(code&&oldRows.length>0);
 const family=showAll||q===current.id||q==='ALL EIGHTS (M) SDN BHD'||(code&&(variants.length>0||code==='T1202'));
 if(!system&&!family)return;
 return {code,system:system?{...old,matches:oldRows}:undefined,family:family?{...current,variants}:undefined};
}
