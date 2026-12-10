import data from '../../lanes/j-i-jackson-stago-local-awards-20261210/receipt.json';
import type {Route} from '../model';

const normal=(s:string)=>s.trim().toLowerCase().replace(/\s+/g,' ');
const buyerAliases=new Set(['jackson health system','public health trust / jackson health system','jackson stago awards']);
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const bySource=(y:number)=>y===2024?data.sources['2024']:data.sources['2025'];

export function JacksonStagoAwards({route,href}:{route:Route;href:(target:Route)=>string}){
 const isOrg=route.page==='organization';
 if((!isOrg&&route.page!=='products')||route.record||(route.jurisdiction&&route.jurisdiction!=='US'))return null;
 const q=normal(route.q);
 const target=(page:'products'|'organization',query:string)=>href({...route,page,q:query,jurisdiction:'US'});
 if(!q&&isOrg&&route.jurisdiction==='US')return <p><a href={target('organization','Jackson Health System')}>Review Jackson Health System procurement awards</a></p>;
 if(!q)return null;
 const rows=data.awards.filter(a=>{
  if(!isOrg&&a.kind!=='service')return false;
  return buyerAliases.has(q)||normal(a.project)===q||a.poNumbersAsPrinted.some(po=>po===q)||
   (!isOrg&&a.modelNamesAsPrinted.some(m=>normal(m)===q));
 });
 if(!rows.length)return null;
 return <section className="ledger" aria-labelledby="jackson-stago-awards-title">
  <p className="kicker">PUBLIC PROCUREMENT · SUPPORTING EVIDENCE</p>
  <h2 id="jackson-stago-awards-title">Jackson Health System: Stago procurement awards</h2>
  <p>Buyer: {data.buyer}. Vendor as printed: {data.vendorAsPrinted}. Showing {rows.length} {rows.length===1?'award row':'award rows'}, counted by project number. A source contract or purchase order does not add another award row.</p>
  <p>The reports’ “Date Completed” and “Contract Value” fields do not confirm completed work, delivery or payment. A service agreement is not an analyzer purchase.</p>
  {!isOrg&&<p>Only model-named service awards appear here. <a href={target('organization','Jackson Health System')}>Review all five reported award rows in Organization</a>.</p>}
  {rows.map(row=>{
   const source=bySource(row.sourceYear);
   return <article className="catalogue-reader" key={row.project} aria-labelledby={'jackson-'+row.project}>
    <h3 id={'jackson-'+row.project}>{row.project}</h3>
    <p>{row.kind==='service'?'Equipment service agreement':'Reagent supplies'} · {row.department}</p>
    <dl><dt>Source contract</dt><dd>{row.sourceContract}</dd><dt>Purchase order {row.poNumbersAsPrinted.length===1?'number':'numbers'}</dt><dd>{row.poNumbersAsPrinted.join(', ')}</dd><dt>Contract Value (USD)</dt><dd>{usd.format(row.contractValueUsd)}</dd><dt>Date Completed as printed</dt><dd><time dateTime={row.dateCompletedIso}>{row.dateCompletedAsPrinted}</time></dd><dt>Term as printed</dt><dd>{row.termAsPrinted}</dd></dl>
    {row.kind==='service'?<p>Equipment names printed: {row.modelNamesAsPrinted.join(' and ')}. No site, serial number or unit count is stated.{row.poNumbersAsPrinted.length>1?' Both purchase-order numbers belong to this one report row; the amount is not allocated between them.':''} {isOrg&&<a href={target('products',row.project)}>Review the equipment names in Product 360</a>}</p>:
     <p>{row.siteExplicitlyNamedInAward?'The report names '+row.siteExplicitlyNamedInAward+'.':'No individual site is stated.'} No analyzer model or reagent catalogue number is stated.</p>}
    <p><a href={source.url+'#page='+source.pdfPage} target="_blank" rel="noreferrer">Miami-Dade procurement report, printed page {source.printedReportPage} (new tab)</a></p>
   </article>;
  })}
  <p>These rows do not establish a facility’s operations today, shipment, a purchase for any named analyzer, or a distributor relationship.</p>
 </section>;
}
