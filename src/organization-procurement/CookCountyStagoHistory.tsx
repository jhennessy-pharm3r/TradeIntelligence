import type {Route} from '../model';
import evidence from './cook-county-stago-history.json';
import earliest from './cook-county-stago-2014.json';

const {buyer,prior,later}=evidence;
const normalize=(value:string)=>value.trim().toLowerCase().replace(/\s+/g,' ');
const buyerQueries=new Set(['cook county health','cook county','cook county stago','cook county health stago']);
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2});
const dt=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const date=(day:string)=><time dateTime={day}>{dt.format(new Date(day))}</time>;
function source(url:string,label:string){return <a href={url} target="_blank" rel="noreferrer">{label} (new tab)</a>;}

export function CookCountyStagoHistory({route,href}:{route:Route;href:(target:Route)=>string}){
 if(route.page!=='organization'||route.record||(route.jurisdiction&&route.jurisdiction!=='US'))return null;
 const q=normalize(route.q),broader=buyerQueries.has(q);
 const showEarliest=broader||q===normalize(earliest.id);
 const showPrior=broader||q===normalize(prior.id),showLater=broader||q===normalize(later.id);
 if(!showEarliest&&!showPrior&&!showLater)return null;
 const target=(query:string)=>href({...route,q:query,jurisdiction:'US'});
 return <section className="ledger" aria-labelledby="cook-county-stago-history-title">
  <p className="kicker">UNITED STATES · SUPPORTING PROCUREMENT EVIDENCE</p>
  <h2 id="cook-county-stago-history-title">Cook County Health: historical Stago procurement</h2>
  <p>These historical Stago records are separate from the Cook County Quantra case.</p>
  {!broader&&<p><a href={target('Cook County Health Stago')}>Compare the historical Stago contracts</a></p>}
  {broader&&<p>Three separate contracts are shown. The two older invoice extracts contain <strong>{earliest.distinctChecksAcross2014And2018} distinct checks</strong>: {earliest.sharedWith2018} appear in both extracts with different invoices. This is not a spending total or a complete payment history.</p>}
  {showEarliest&&<article className="catalogue-reader" aria-labelledby="cook-stago-2014">
   <h3 id="cook-stago-2014">{earliest.id} · Corrected board amount and matching checks</h3>
   <p>The board approved a correction on {date(earliest.correctionBoardDate)}, changing the {date(earliest.originalBoardDate)} ceiling from {usd.format(earliest.originalCeilingUsd)} to <strong>{usd.format(earliest.correctedCeilingUsd)}</strong>. Those figures describe one procurement, not two awards or payments.</p>
   <p>The corrected form covers {earliest.hospitalScope.join(' and ')} from {date(earliest.termStart)} to {date(earliest.termEnd)}. There are {earliest.matchingChecks} matching checks for the {earliest.invoiceIds} distinct invoice IDs in the exact-contract response. {earliest.checksOutsideTerm} checks are dated after the printed term; that does not establish a contract extension.</p>
   <details><summary>Original records: earlier amount, correction, invoice and shared check</summary>
    <p>The invoice register has {earliest.invoiceRows} rows. Matched checks are dated {date(earliest.firstCheckDate)} to {date(earliest.lastCheckDate)}; {earliest.checksWithOtherInvoices} also list invoices not in the exact-contract result.</p>
    <ul><li>{source(earliest.agendaSource,'2014 board agenda, PDF page 5')}</li><li>{source(earliest.correctionSource,'Stamped correction, PDF page 13')}</li><li>{source(earliest.invoiceSource,'Exact-contract invoice register')}</li><li>{source(earliest.sharedCheckSource,'Example check shared with the 2018 contract')}</li></ul>
   </details>
  </article>}
  {showPrior&&<article className="catalogue-reader" aria-labelledby="cook-stago-prior">
   <h3 id="cook-stago-prior">{prior.id} · Prior contract and matching checks</h3>
   <p>{buyer} lists {prior.sellerAsNamed} in the invoice register. A later board form records a {date(prior.retrospectiveBoardDate)} approval up to <strong>{usd.format(prior.ceilingUsd)}</strong> for {date(prior.termStart)} to {date(prior.termEnd)}.</p>
   <p><strong>{prior.matchingChecks} checks match</strong> the exact-contract invoice records, from {date(prior.firstMatchedCheck)} to {date(prior.lastMatchedCheck)}. The invoice register has {prior.invoiceRows} rows, {prior.invoiceIds} distinct invoice IDs and {prior.purchaseOrders} purchase orders. {prior.sharedChecks} checks also list invoices outside the exact-contract result, so this is not a contract spending total.</p>
   <details><summary>Budget lines, invoice offices and original records</summary>
    <ul>{prior.reportedBudgetRows.map(row=><li key={row.start}>{row.scope}: {usd.format(row.amountUsd)}, reported start {date(row.start)}.</li>)}</ul>
    <p>These are separate budget lines under the same contract, not payments. The invoice register assigns rows to {prior.accountingOffices.map(o=>o.label+' ('+o.rows+')').join(', ')}. Accounting labels do not identify installed equipment or a shipping destination.</p>
    <ul><li>{source(prior.budgetSource,'Mid-year budget report, PDF page 95')}</li><li>{source(later.requestSource,'Later board form reporting prior approval, PDF page 22')}</li><li>{source(prior.invoiceSource,'Exact-contract invoice register')}</li><li>{source(prior.exampleCheckSource,'Check register example')}</li></ul>
   </details>
  </article>}
  {showLater&&<article className="catalogue-reader" aria-labelledby="cook-stago-later">
   <h3 id="cook-stago-later">{later.id} · Board action, no exact invoice match</h3>
   <p>Request {later.requestNumber} names {later.sellerAsNamed}, {later.hospitalScope.join(' and ')}, and a ceiling of <strong>{usd.format(later.requestedCeilingUsd)}</strong> for {date(later.requestedStart)} to {date(later.requestedEnd)}. The {date(later.boardMotionDate)} procurement motion passed, but the minutes list this request as pending compliance review at that meeting.</p>
   <p>The exact contract query returned {later.exactInvoiceRows} invoice rows. That does not establish no payments. A signed contract, item-specific compliance clearance and current status were not verified.</p>
   <details><summary>Original records: request, board minutes, compliance and invoice search</summary>
    <ul><li>{source(later.requestSource,'Finance packet, PDF page 22')}</li><li>{source(later.minutesSource,'Board minutes, PDF page 2')}</li><li>{source(later.complianceSource,'Later compliance table, PDF page 120')}</li><li>{source(later.invoiceSource,'Exact-contract invoice query')}</li></ul>
   </details>
  </article>}
  <p>The reviewed records do not identify an analyzer model, establish delivery or installation, or document imports.</p>
 </section>;
}
