import Reader from './FederalStagoContractHistoryBody';
import {routeHref,type Route} from '../model';

const federalIndex='canadabuys-stago-contracts';
const exactContracts=new Set([
 'cw2405418','cw2426592','w6369-19a026/001/pv','w7702-125352/001/wpg','w7702-196121/001/edm',
 'w7702-206189/001/cal','w7719-185412/001/kin','w7719-215527/001/kin'
]);
const federalHeading='federal-stago-procurement-heading';
const federalCaseHeading='federal-stago-procurement-record-heading';

export function FederalStagoContractHistory({route,href=routeHref}:{route:Route;href?:(target:Route)=>string}){
 if(route.page!=='organization'||route.record||!['','CA'].includes(route.jurisdiction))return null;
 const q=route.q.trim().toLowerCase();
 const key=q.startsWith('canadabuys-')?q.slice('canadabuys-'.length):q;
 const exact=exactContracts.has(key)?key.toUpperCase():null;
 const index=q===federalIndex;
 const scoped=(query:string)=>href({...route,q:query,jurisdiction:'CA',record:''});
 if(!exact&&!index){
  if(route.jurisdiction!=='CA'||(q&&!['stago canada','stago canada ltd','stago canada ltd.','stago canada ltée'].includes(q)))return null;
  return <p><a href={scoped(federalIndex)} data-finding-opener="canadabuys:index" data-finding-destination={federalHeading}>Review federal Stago Canada procurement</a></p>;
 }
 return <section className="ledger federal-stago-procurement" aria-labelledby={exact?federalCaseHeading:federalHeading}>
  <p className="kicker">SUPPORTING PROCUREMENT EVIDENCE · NOT IN PUBLISHED COUNTS</p>
  <h2 id={exact?federalCaseHeading:federalHeading} tabIndex={-1}>{exact?'CanadaBuys contract '+exact:'Federal Stago Canada procurement'}</h2>
  {exact&&<p><a href={scoped(federalIndex)} data-finding-opener={'canadabuys:index:'+exact} data-finding-destination={federalHeading}>Browse federal Stago Canada procurement</a></p>}
  <Reader exact={exact} open={id=>scoped('canadabuys-'+id)} existing={scoped('W6369-17A013/001/PV')} destination={federalCaseHeading}/>
 </section>;
}
