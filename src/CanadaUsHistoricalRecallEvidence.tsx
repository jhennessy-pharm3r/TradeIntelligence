import cases from '../lanes/j-i-ca-us-historical-recall-reader/runtime.json';
import moreCases from '../lanes/j-i-ca-us-ddi-antixa-reader/runtime.json';
import udi from '../lanes/j-i-stago-recall-udi-reader/runtime.json';
import type {Route} from './model';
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
export function CanadaUsHistoricalRecallEvidence({route}:{route:Route}){
 if((route.page!=='products'&&route.page!=='regulation')||route.record||!['','CA','US'].includes(route.jurisdiction))return null;
 const q=clean(route.q);
 const entry=allCases.find(x=>x.id===q||x.fda.some(f=>f.id===q));
 if(!entry)return null;
 const isCa=entry.id===q;
 if((route.jurisdiction==='CA'&&!isCa)||(route.jurisdiction==='US'&&isCa))return null;
 const us=isCa?entry.fda:entry.fda.filter(x=>x.id===q);
 const matchCount=us.reduce((sum,f)=>sum+(f.lots??0),0);
 return <section className="ledger" aria-labelledby="ca-us-historical-recall-title">
  <p className="kicker">HISTORICAL SAFETY EVIDENCE · NOT IN PUBLISHED COUNTS</p>
  <h2 id="ca-us-historical-recall-title" tabIndex={-1}>Historical recall comparison {entry.id}</h2>
  {matchCount>0?<p>{matchCount} unique {matchCount===1?'lot match':'lot matches'} across the Canadian and U.S. records in this comparison.</p>:
   <p>Product reference only. Health Canada did not list individual lots, so the lots cannot be matched across authorities.</p>}
  {entry.id==='RA-68488'&&<p>Health Canada lists the same two lots under two analyzer-system labels. They count once.</p>}
  {entry.id==='RA-71861'&&<p>Canada omits leading zeros from the two references. The original lot markers and shorter references are preserved below.</p>}
  {entry.id==='RA-41243'&&<p>This is the 2014 Anti-Xa recall, not the 2025 event. Both notices print the US suffix in the catalogue number; it does not establish a destination.</p>}
  <p>Each regulator’s dates and classifications refer to its own record. These notices do not establish a shipment, route, or quantity delivered.</p>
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
   <h3 id={'us-historical-'+row.id}>FDA {row.id}</h3>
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
   <a href={row.url} target="_blank" rel="noreferrer">Open FDA recall record {row.id}</a>
   <RegistryIdentity recall={row.id} reference={row.reference}/>
  </article>)}
 </section>;
}
