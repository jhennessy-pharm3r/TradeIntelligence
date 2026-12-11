import {FdaDdiDecisionsInRecall} from './FdaDdiClearanceLinks';
import {useLayoutEffect,useRef,type MouseEvent} from 'react';
import cases from '../lanes/j-i-ca-us-historical-recall-reader/runtime.json';
import moreCases from '../lanes/j-i-ca-us-ddi-antixa-reader/runtime.json';
import udi from '../lanes/j-i-stago-recall-udi-reader/runtime.json';
import {routeHref,type Route} from './model';
import laterDdi from '../lanes/j-i-ddi-fda-dated-lots-reader/runtime.json';
import {TaiwanRegistryLinkFromUs} from './TaiwanRecallRegistryLinks';

type RecallCase={
 id:string;
 canada:{url:string;hazardClass:string;dateStarted:string;datePosted:string;dateStartedLabel?:string;datePostedLabel?:string;
   sourceProductRows:{reportedLabel:string;catalogueAsPrinted:string;lotTokensAsPrinted:string[]}[]};
 fda:{id:string;event:string;url:string;reference:string;hazardClass:string;lots:number|null;
   dates:{'Date Initiated by Firm':string;'Create Date'?:string;'Date Posted'?:string};
   lotTokensAsPrinted?:string[];primaryDiAsPrinted?:string|null;quantity?:{value:number;unit:string}}[];
};
const allCases:RecallCase[]=[...cases,...moreCases];

const Time=({value}:{value:string})=><time dateTime={value}>{value}</time>;
const clean=(v:string)=>v.trim().toUpperCase();
const sourceCatalogue='https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf';
function RegistryIdentity({recall,reference}:{recall:string;reference:string}){
 const row=udi.find(x=>x.recall===recall&&x.reference===reference);
 if(!row)return null;
 return <details>
  <summary>Check the U.S. device label record</summary>
  <p>{row.printedInRecall?'The FDA recall prints this primary device identifier.':'The catalogue reference agrees with the U.S. model number. The FDA recall does not print this device identifier.'}</p>
  <dl>
    <dt>U.S. primary device identifier</dt><dd><a href={'https://accessgudid.nlm.nih.gov/devices/'+row.primary} target="_blank" rel="noreferrer">{row.primary}</a></dd>
    {row.unitOfUse&&<><dt>Unit-of-use identifier on the same record</dt><dd>{row.unitOfUse}</dd></>}
    <dt>Manufacturer catalogue reference</dt><dd><a href={sourceCatalogue+'#page='+row.cataloguePage} target="_blank" rel="noreferrer">{row.reference}</a></dd>
    <dt>Version or Model in AccessGUDID</dt><dd>{row.model}</dd>
    <dt>Catalogue Number in AccessGUDID</dt><dd>Not supplied</dd>
    <dt>Labeler as reported</dt><dd>{row.labeler}</dd>
    <dt>Public registry version date</dt><dd><Time value={row.publisherVersionDate}/></dd>
  </dl>
  <TaiwanRegistryLinkFromUs primary={row.primary}/>
  <p>The registry date is not a recall date. This U.S. device record does not establish Canadian registration, delivery, or current availability. Source: <a href="https://accessgudid.nlm.nih.gov/terms" target="_blank" rel="noreferrer">AccessGUDID (NLM and FDA)</a>. The agencies do not endorse this app.</p>
 </details>;
}
const displayQuantity=(n:number)=>n.toLocaleString('en-US');
type RecallTransition={from:string;to:string;source:string;target:string;landed:boolean};
export function CanadaUsHistoricalRecallEvidence({route}:{route:Route}){
 const current=routeHref(route);
 const pending=useRef<RecallTransition|null>(null);
 useLayoutEffect(()=>{
  const step=pending.current;
  if(!step)return;
  if(current===step.to){
   const next=document.getElementById(step.target);
   if(next){next.focus();step.landed=true;}
  }else if(current===step.from){
   if(step.landed){document.getElementById(step.source)?.focus();step.landed=false;}
  }else pending.current=null;
 },[current]);
 const remember=(event:MouseEvent<HTMLAnchorElement>,to:string,source:string,target:string)=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||current===to)return;
  pending.current={from:current,to,source,target,landed:false};
 };
 if((route.page!=='products'&&route.page!=='regulation')||route.record||!['','CA','US'].includes(route.jurisdiction))return null;
 const q=clean(route.q);
 if(q===laterDdi.id){
  if(route.jurisdiction==='CA')return null;
  const older=routeHref({...route,q:route.jurisdiction==='US'?'Z-0205-2026':'RA-78085'});
  return <section className="ledger" aria-labelledby="later-ddi-fda-title">
   <p className="kicker">FDA SAFETY EVIDENCE · NOT IN PUBLISHED COUNTS</p>
   <h2 id="later-ddi-fda-title" tabIndex={-1}>Later FDA D-Di recall {laterDdi.id}</h2>
   <p>Same device identifier as the earlier D-Di recall, different lots. None of these lots match Health Canada notice RA-78085.</p>
   <dl>
    <dt>FDA event ID</dt><dd>{laterDdi.event}</dd>
    <dt>Catalogue reference and primary device identifier</dt><dd>{laterDdi.reference} · <a href={laterDdi.deviceUrl} target="_blank" rel="noreferrer">{laterDdi.di}</a></dd>
    <dt>Recall classification</dt><dd>{laterDdi.hazardClass}</dd>
    <dt>Date initiated by firm</dt><dd><Time value={laterDdi.initiated}/></dd>
    <dt>Date posted</dt><dd><Time value={laterDdi.posted}/></dd>
    <dt>FDA quantity in commerce</dt><dd>{displayQuantity(laterDdi.quantity.total)} units: {displayQuantity(laterDdi.quantity.us)} U.S. and {displayQuantity(laterDdi.quantity.outsideUs)} outside the U.S.</dd>
   </dl>
   <p>Outside the U.S. is not a Canada count. The records do not verify shipments or quantities by lot.</p>
   <p>Entry {laterDdi.lotConflict.row} differs: the UDI row shows lot {laterDdi.lotConflict.udiLot} with expiry <Time value={laterDdi.lotConflict.udiExpiry}/>, but the separate list shows {laterDdi.lotConflict.listedLot}. That expiry cannot be assigned to {laterDdi.lotConflict.listedLot} from this record.</p>
   <details><summary>FDA lot numbers and a discrepancy</summary>
    <p>The FDA prints {laterDdi.udiRowCount} UDI rows with {laterDdi.lots.length} distinct lot numbers. Its separate numbered list shows {laterDdi.numberedLotList.length} distinct lots.</p>
    <ul aria-label="Lot numbers in the FDA UDI rows">{laterDdi.lots.map(lot=><li key={lot.id}>{lot.id} · {lot.id===laterDdi.lotConflict.udiLot?'UDI expiries as printed ':'expiry '}{lot.expiryAsPrinted.map((value,i)=><span key={value}>{i?', ':''}<Time value={value}/></span>)}</li>)}</ul>
   </details>
   <FdaDdiDecisionsInRecall recall={laterDdi.id}/>
   <p><a href={laterDdi.url} target="_blank" rel="noreferrer">Open FDA record {laterDdi.id}</a></p>
   <p><a id="ddi-earlier-link" href={older} onClick={e=>remember(e,older,'ddi-earlier-link','ca-us-historical-recall-title')}>Compare the earlier D-Di recall</a></p>
  </section>;
 }
 const entry=allCases.find(x=>x.id===q||x.fda.some(f=>f.id===q));
 if(!entry)return null;
 const isCa=entry.id===q;
 if((route.jurisdiction==='CA'&&!isCa)||(route.jurisdiction==='US'&&isCa))return null;
 const us=isCa?entry.fda:entry.fda.filter(x=>x.id===q);
 const matchCount=us.reduce((sum,f)=>sum+(f.lots??0),0);
 const later=routeHref({...route,q:laterDdi.id});
 return <section className="ledger" aria-labelledby="ca-us-historical-recall-title">
  <p className="kicker">HISTORICAL SAFETY EVIDENCE · NOT IN PUBLISHED COUNTS</p>
  <h2 id="ca-us-historical-recall-title" tabIndex={-1}>Historical recall comparison {entry.id}</h2>
  {matchCount>0?<p>{matchCount} unique {matchCount===1?'lot match':'lot matches'} across the Canadian and U.S. records in this comparison.</p>:
   <p>Product reference only. Health Canada did not list individual lots, so the lots cannot be matched across authorities.</p>}
  {entry.id==='RA-68488'&&<p>Health Canada lists the same two lots under two analyzer-system labels. They count once.</p>}
  {entry.id==='RA-71861'&&<p>Canada omits leading zeros from the two references. The original lot markers and shorter references are preserved below.</p>}
  {entry.id==='RA-41243'&&<p>This is the 2014 Anti-Xa recall, not the 2025 event. Both notices print the US suffix in the catalogue number; it does not establish a destination.</p>}
  <p>Each regulator’s dates and classifications refer to its own record. These notices do not establish a shipment, route, or quantity delivered.</p>
  {entry.id==='RA-78085'&&route.jurisdiction!=='CA'&&<p><a id="ddi-later-link" href={later} onClick={e=>remember(e,later,'ddi-later-link','later-ddi-fda-title')}>Compare the later FDA D-Di recall</a>. It lists different lots despite sharing the same device identifier.</p>}
  {route.jurisdiction!=='US'&&<article className="catalogue-reader" aria-labelledby="ca-historical-safety-title">
   <h3 id="ca-historical-safety-title">Health Canada {entry.id}</h3>
   <dl>
    <dt>Hazard classification</dt><dd>{entry.canada.hazardClass}</dd>
    <dt>{entry.canada.dateStartedLabel??'Starting date'}</dt><dd><Time value={entry.canada.dateStarted}/></dd>
    <dt>{entry.canada.datePostedLabel??'Posting date'}</dt><dd><Time value={entry.canada.datePosted}/></dd>
   </dl>
   <ul>{entry.canada.sourceProductRows.map(row=><li key={row.reportedLabel}>{row.reportedLabel} · {row.catalogueAsPrinted} · {row.lotTokensAsPrinted.length?row.lotTokensAsPrinted.join(', '):'Individual lots not listed'}</li>)}</ul>
   <a href={entry.canada.url} target="_blank" rel="noreferrer">Open Health Canada notice {entry.id}</a>
  </article>}
  {route.jurisdiction!=='CA'&&us.map(row=><article key={row.id} className="catalogue-reader" aria-labelledby={'us-historical-'+row.id}>
   <h3 tabIndex={-1} id={'us-historical-'+row.id}>FDA {row.id}</h3>
   <dl>
    <dt>FDA event ID</dt><dd>{row.event}</dd>
    <dt>Recall class</dt><dd>{row.hazardClass}</dd>
    <dt>Catalogue reference</dt><dd>{row.reference}</dd>
    {row.quantity&&<>
      <dt>Lots in the FDA notice</dt><dd>{row.lotTokensAsPrinted?.join(', ')}</dd>
      {row.primaryDiAsPrinted&&<><dt>UDI-DI as printed by the FDA</dt><dd>{row.primaryDiAsPrinted}</dd></>}
      <dt>FDA quantity in commerce</dt><dd>{row.quantity.value.toLocaleString('en-US')} {row.quantity.unit}</dd>
    </>}
    {Object.entries(row.dates).map(([label,date])=>typeof date==='string'&&<div key={label}><dt>{label}</dt><dd><Time value={date}/></dd></div>)}
   </dl>
   {row.quantity&&<p>The FDA quantity is for its whole record, not a Canada count or a count by lot.</p>}
   <FdaDdiDecisionsInRecall recall={row.id}/>
   <a href={row.url} target="_blank" rel="noreferrer">Open FDA recall record {row.id}</a>
   <RegistryIdentity recall={row.id} reference={row.reference}/>
  </article>)}
 </section>;
}
