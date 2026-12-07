import {routeHref,type Route} from './model';

import award from './organization-procurement/chile-santa-cruz-award.json' with {type:'json'};

const normalize=(q:string)=>q.toLowerCase().trim().replace(/\s+/g,' ');
const awardKeys=new Set([award.tender.toLowerCase(),award.ocid.toLowerCase(),award.id,award.buyerId.toLowerCase(),award.sellerId.toLowerCase(),normalize(award.buyer),normalize(award.seller)]);
const clp=(n:number)=>'CLP '+n.toLocaleString('en-US');
export function selectChileStagoAward(route:Route){
 if(!['organization','products'].includes(route.page)||route.record||(route.jurisdiction&&route.jurisdiction!=='CL'))return [];
 const q=normalize(route.q);
 if(awardKeys.has(q)||(!q&&route.jurisdiction==='CL'))return award.lines;
 return award.lines.filter(l=>q===l.id||q===normalize(l.title));
}
export function ChileStagoAward({route,href=routeHref}:{route:Route;href?:(route:Route)=>string}){
 const lines=selectChileStagoAward(route);
 if(!lines.length)return null;
 return <section className="ledger" aria-labelledby="chile-stago-award">
  <p className="kicker">CHILE · SUPPORTING PROCUREMENT EVIDENCE</p>
  <h2 id="chile-stago-award">Hospital de Santa Cruz: Stago cuvette award</h2>
  <p>ChileCompra records <strong>{award.buyer}</strong> as buyer and <strong>{award.seller}</strong> as supplier on <time dateTime={award.date}>{award.date}</time>. These are procurement roles, not evidence of ownership or a current trading relationship.</p>
  <ul>{lines.map(l=><li key={l.id}><strong>{l.title}</strong> · item {l.id}. {l.rolls} rolls at {clp(l.unitClp)} each ({clp(l.unitClp*l.rolls)} calculated line value). {lines.length>1&&<a href={href({...route,q:l.id,jurisdiction:'CL'})}>Open award item {l.id}</a>}</li>)}</ul>
  {lines.length===1&&<p><a href={href({...route,q:award.tender,jurisdiction:'CL'})}>See both cuvette lines in this award</a></p>}
  <p>The two lines belong to the same award, {award.id}. They cover cuvettes, not analyzer purchases. Neither line prints a catalogue reference. The award does not establish delivery, payment, regulatory authorization or a shipment. These supporting records are outside published findings and downloads.</p>
  <details><summary>Open the original records and identifiers</summary>
   <p>Publisher: ChileCompra. <a href={award.licence} target="_blank" rel="noreferrer">CC0 source data</a>.</p>
   <p>Buyer {award.buyerId} · Supplier {award.sellerId} · Open contracting record {award.ocid}. Award timestamp as filed: {award.timestamp}.</p>
   <ul><li><a href={award.awardSource} target="_blank" rel="noreferrer">Official award data</a>, release {award.awardRelease}, award {award.id}, items {lines.map(x=>x.id).join(', ')}.</li>
    <li><a href={award.tenderSource} target="_blank" rel="noreferrer">Official tender data</a>, {award.tender}. Its item descriptions are generic; the award names the cuvettes.</li>
    <li><a href={award.notice} target="_blank" rel="noreferrer">Official buyer notice</a>, {lines.length===1?'item ':'items '}{lines.map(l=>l.displayItem).join(', ')}.</li></ul>
  </details>
 </section>;
}
