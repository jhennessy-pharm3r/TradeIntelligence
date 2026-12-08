import {routeHref,type Route} from './model';

import award from './organization-procurement/chile-santa-cruz-award.json' with {type:'json'};

import priorAward from './organization-procurement/chile-santa-cruz-2017-award.runtime.json' with {type:'json'};

const normalize=(q:string)=>q.toLowerCase().trim().replace(/\s+/g,' ');
const awardKeys=new Set([award.tender.toLowerCase(),award.ocid.toLowerCase(),award.id,award.buyerId.toLowerCase(),award.sellerId.toLowerCase(),normalize(award.buyer),normalize(award.seller)]);
const clp=(n:number)=>'CLP '+n.toLocaleString('en-US');
export function selectChileStagoAward(route:Route){
 if(!['organization','products'].includes(route.page)||route.record||(route.jurisdiction&&route.jurisdiction!=='CL'))return [];
 const q=normalize(route.q);
 if(awardKeys.has(q)||(!q&&route.jurisdiction==='CL'))return award.lines;
 return award.lines.filter(l=>q===l.id||q===normalize(l.title));
}
const priorKeys=new Set([priorAward.tender.toLowerCase(),priorAward.ocid.toLowerCase(),priorAward.award.id,priorAward.line.id]);
export function selectChileHistoricCuvetteLine(route:Route){
 if(!['organization','products'].includes(route.page)||route.record||(route.jurisdiction&&route.jurisdiction!=='CL'))return;
 const q=normalize(route.q);
 return priorKeys.has(q)||(!q&&route.jurisdiction==='CL')?priorAward:undefined;
}

function HistoricCuvetteAward({record}:{record:typeof priorAward}){
 const date=record.award.date.slice(0,10);
 return <section className="ledger" aria-labelledby="chile-2017-cuvette-award">
  <p className="kicker">CHILE · SUPPORTING PROCUREMENT EVIDENCE</p>
  <h2 id="chile-2017-cuvette-award">Hospital de Santa Cruz: 2017 cuvette award</h2>
  <p>ChileCompra lists <strong>STA Satellite cuvettes, 6 × 220 pack</strong> as item {record.line.id} on <time dateTime={date}>{date}</time>. Awarded quantity: {record.line.quantity} boxes at {clp(record.line.unitPrice)} each ({clp(record.line.unitPrice*record.line.quantity)} for the line).</p>
  <p>The full award ({clp(record.award.amount)}) includes other lines. It names {record.award.supplierCount} suppliers but does not say who supplied this line or give a catalogue reference for it.</p>
  <p>This is separate from the 2025 Santa Cruz award. It does not establish delivery, payment, a shipment or which exact catalogue reference was supplied.</p>
  <details><summary>Open the original 2017 award</summary><p><a href={record.source} target="_blank" rel="noreferrer">Official ChileCompra award data (new tab)</a> · tender {record.tender} · award {record.award.id} · item {record.line.id}.</p><p>Publisher: ChileCompra · <a href={record.licence} target="_blank" rel="noreferrer">CC0 source data</a>.</p></details>
 </section>;
}

export function ChileStagoAward({route,href=routeHref}:{route:Route;href?:(route:Route)=>string}){
 const lines=selectChileStagoAward(route);
 const historical=selectChileHistoricCuvetteLine(route);
 if(!lines.length&&!historical)return null;
 return <>{lines.length>0&&<section className="ledger" aria-labelledby="chile-stago-award">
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
 </section>}{historical&&<HistoricCuvetteAward record={historical}/>}</>;
}
