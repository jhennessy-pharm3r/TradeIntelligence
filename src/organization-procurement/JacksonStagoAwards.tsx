import baseline from '../../lanes/j-i-jackson-stago-local-awards-20261210/receipt.json';
import additional from '../../lanes/j-i-jackson-stago-awards-extension-20261210/receipt.json';
import type {Route} from '../model';

const normal=(s:string)=>s.trim().toLowerCase().replace(/\s+/g,' ');
const buyerAliases=new Set(['jackson health system','public health trust / jackson health system','jackson stago awards']);
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const reportKeys={2024:'2024-11-21',2025:'2025-09-18'} as const;
const sources={
 ...additional.sources,
 '2024-11-21':{...baseline.sources['2024'],reportPeriod:'August 1 - September 30, 2024'},
 '2025-09-18':{...baseline.sources['2025'],reportPeriod:'June 1 - July 31, 2025'},
};
const reports=[
 ...baseline.awards.map(({sourceYear,...row})=>({...row,reportKey:reportKeys[sourceYear as keyof typeof reportKeys]})),
 ...additional.additionalObservations,
].sort((a,b)=>a.reportKey.localeCompare(b.reportKey)||a.project.localeCompare(b.project));
const overlap=additional.reusedProject.project;
const keyCount=(rows:typeof reports)=>new Set(rows.map(r=>r.project)).size;

export function JacksonStagoAwards({route,href}:{route:Route;href:(target:Route)=>string}){
 const isOrg=route.page==='organization';
 if((!isOrg&&route.page!=='products')||route.record||(route.jurisdiction&&route.jurisdiction!=='US'))return null;
 const q=normal(route.q);
 const target=(page:'products'|'organization',query:string)=>href({...route,page,q:query,jurisdiction:'US'});
 if(!q&&isOrg&&route.jurisdiction==='US')return <p><a href={target('organization','Jackson Health System')}>Review Jackson Health System procurement records</a></p>;
 if(!q)return null;
 const rows=reports.filter(a=>{
  if(!isOrg&&a.kind!=='service')return false;
  return buyerAliases.has(q)||normal(a.project)===q||a.poNumbersAsPrinted.some(po=>po===q)||
   (!isOrg&&a.modelNamesAsPrinted.some(m=>normal(m)===q));
 });
 if(!rows.length)return null;
 const distinct=keyCount(rows),hasOverlap=rows.some(row=>row.project===overlap),comparisonHref=target('organization',overlap);
 return <section className="ledger" aria-labelledby="jackson-stago-awards-title">
  <p className="kicker">PUBLIC PROCUREMENT · SUPPORTING EVIDENCE</p>
  <h2 id="jackson-stago-awards-title">Jackson Health System: Stago procurement records</h2>
  <p>Buyer: {baseline.buyer}. Vendor as printed: {baseline.vendorAsPrinted}. Showing {rows.length} {rows.length===1?'report row':'report rows'} across {distinct} distinct {distinct===1?'project number':'project numbers'} in the reviewed sources, not a complete procurement history.</p>
  <p>The reports’ “Date Completed” and “Contract Value” fields do not confirm completed work, delivery or payment. A service agreement is not an analyzer purchase.</p>
  {hasOverlap&&<p>Two reports use project {overlap} but show different source contracts, purchase orders, dates and values. Do not add the values or assume that one record replaced the other. {q!==normal(overlap)&&<a href={comparisonHref}>Compare both report rows for this project</a>}</p>}
  {!isOrg&&<p>Only model-named service records appear here. <a href={target('organization','Jackson Health System')}>Review all eleven report rows in Organization</a>.</p>}
  {rows.map(row=>{
   const source=sources[row.reportKey as keyof typeof sources];
   const id='jackson-'+row.project+'-'+row.reportKey;
   return <article className="catalogue-reader" key={id} aria-labelledby={id}>
    <h3 id={id}>{row.project}{row.project===overlap?' · '+source.reportPeriod:''}</h3>
    <p>{row.kind==='service'?'Equipment service agreement':'Reagent supplies'} · Reported department: {row.department}</p>
    <dl><dt>Report period</dt><dd>{source.reportPeriod}</dd><dt>Source contract</dt><dd>{row.sourceContract}</dd><dt>Purchase order {row.poNumbersAsPrinted.length>1?'numbers':'number'}</dt><dd>{row.poNumbersAsPrinted.length?row.poNumbersAsPrinted.join(', '):'Not a column in this report'}</dd><dt>Contract Value (USD)</dt><dd>{usd.format(row.contractValueUsd)}</dd><dt>Date Completed as printed</dt><dd>{row.dateCompletedIso?<time dateTime={row.dateCompletedIso}>{row.dateCompletedAsPrinted}</time>:'Not a column in this report'}</dd><dt>Term as printed</dt><dd>{row.termAsPrinted}</dd></dl>
    {row.kind==='service'?<p>Equipment names printed: {row.modelNamesAsPrinted.join(' and ')}. The department label is not proof of an installed unit or a count.{row.poNumbersAsPrinted.length>1?' Both purchase-order numbers belong to this one report row; the amount is not allocated between them.':''} {isOrg&&<a href={target('products',row.project)}>Review the equipment names in Product 360</a>}</p>:
     <p>{row.siteExplicitlyNamedInAward?'The report names '+row.siteExplicitlyNamedInAward+'.':'The description does not name an individual site.'} No analyzer model or reagent catalogue number is stated.</p>}
    <p><a href={source.url+'#page='+source.pdfPage} target="_blank" rel="noreferrer">Miami-Dade procurement report, printed page {source.printedReportPage} (new tab)</a></p>
   </article>;
  })}
  <p>These records do not establish a facility’s operations today, shipment, a purchase for any named analyzer, or a distributor relationship.</p>
 </section>;
}
