import type {Route} from './model';
import {selectFreeProteinSRelated} from './free-protein-s-related-notices';
import {FreeProteinSRelatedNotices} from './FreeProteinSRelatedNotices';
import {selectFreeProteinSEvidence} from './free-protein-s-safety-evidence';

export function FreeProteinSSafetyEvidence({route,href}:{route:Route;href:(target:Route)=>string}){
 const result=selectFreeProteinSEvidence(route);
 const related=selectFreeProteinSRelated(route);
 if(!result&&!related.length)return null;
 return <section className="ledger" aria-labelledby="free-protein-s-evidence-title">
  <p className="kicker">PRODUCT SAFETY · SUPPORTING EVIDENCE</p>
  <h2 id="free-protein-s-evidence-title">STA Liatest Free Protein S safety records</h2>
  <p>Compare what each authority published. A matching lot and device identifier do not establish where a lot was sold or shipped.</p>
  {result?.compareComplete&&<p><strong>Four exact lot and device-identifier matches.</strong> The FDA record covers four lots of REF 00516. The Dutch and Swiss copies of the same manufacturer notice list those four plus seven more across REFs 00516 and 00527.</p>}
  <div className="catalogue-reader">
   {result?.reports.map(({source,rows})=><article key={source.country} aria-label={source.authority}>
    <h3>{source.authority} · {source.id}</h3>
    <p>{source.type} · {source.country==='US'||source.country==='GB'?'posted':'manufacturer letter dated'} <time dateTime={source.date}>{source.date}</time>.</p>
    {source.country==='US'&&<p>FDA event {source.event}. The firm initiated the recall February 4, 2026. FDA gives 369 as quantity in commerce for the complete record, with no unit or breakdown by lot or location.</p>}
    {source.country==='GB'&&<p>The UK index lists the product in 2 mL and 6 mL. The linked notice was not verified for UK lot numbers, so this entry does not assign any lots to the UK notice.</p>}
    {source.country!=='US'&&source.country!=='GB'&&<p>The manufacturer notice lists seven lots of REF 00516 and four lots of REF 00527. This is not a local distribution list.</p>}
    {rows.length>0&&<details><summary>{rows.length} listed {rows.length===1?'lot':'lots'} in this view</summary>
     <ul>{rows.map(row=><li key={row.udi}>REF {row.ref} · lot {row.lot}</li>)}</ul>
    </details>}
    <p><a href={source.url} target="_blank" rel="noreferrer">Open {source.authority} source (new tab)</a></p>
    <details><summary>Source verification</summary><p>Original {source.country==='US'||source.country==='GB'?'HTML':'PDF, page 1'} SHA-256: <code style={{overflowWrap:'anywhere'}}>{source.sha256}</code></p></details>
   </article>)}
  </div>
  <FreeProteinSRelatedNotices records={related}/>
  <p>Supporting evidence only. Published recall counts, exports and product totals are unchanged. This comparison does not confirm current recall status.</p>
  {route.page==='products'&&<p><a href={href({...route,page:'regulation'})}>Open these safety records in Regulatory Exposure</a></p>}
 </section>;
}
