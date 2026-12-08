import {routeHref,type Route} from './model';
import {selectTwDdiAffectedImports,twDdiJurisdiction,twDdiPermit,twDdiPermitCompanion as permit,twDdiRef,twDdiUdi} from './tw-ddi-affected-imports';

const routeNames={products:'Product 360',trade:'Trade',regulation:'Regulatory Exposure'} as const;
export function TwDdiAffectedImports({route}:{route:Route}){
 const view=selectTwDdiAffectedImports(route);
 if(!view)return null;
 const href=(page:Route['page'],q=route.q,twRegister?:Route['twRegister'])=>routeHref({...route,page,q,record:'',jurisdiction:twDdiJurisdiction,twRegister});
 if(view.kind==='entry')return <aside className="evidence-panel" aria-label="Taiwan import evidence">
  <strong>Taiwan FDA reported affected imports for one Stago product.</strong>{' '}
  <a href={href('trade',twDdiRef)}>Open the two reports for REF {twDdiRef}</a>.
 </aside>;
 return <section className="ledger" aria-labelledby="tw-ddi-affected-imports">
  <p className="kicker">TAIWAN FDA · AFFECTED IMPORT AGGREGATES, NOT SHIPMENTS</p>
  <h2 id="tw-ddi-affected-imports">Taiwan FDA affected imports: STA-LIATEST D-DI Plus</h2>
  <p>REF <strong>{twDdiRef}</strong> · UDI-DI {twDdiUdi}. Both notices cite Taiwan permit {twDdiPermit}; neither verifies its current status.</p>
  {view.rows.map(n=><article className="catalogue-reader" aria-labelledby={'tw-ddi-'+n.notice} key={n.notice}>
   <h3 id={'tw-ddi-'+n.notice}>{n.action} · {n.published.slice(0,4)}</h3>
   <p><strong>{n.units} affected units reported imported</strong> across lots {n.lots.join(' and ')}. The authority does not give a count for each lot.</p>
   <p>Published <time dateTime={n.published}>{n.published}</time> · last maintained <time dateTime={n.maintained}>{n.maintained}</time>.</p>
   <details><summary>Action and original source</summary>
    <p>{n.localAction} The notices name 成信新貿易股份有限公司 for the local action, not as the customs importer of record.</p>
    <p><a href={n.url} target="_blank" rel="noreferrer">Original Taiwan FDA notice {n.notice} (new tab)</a></p>
   </details>
   {view.rows.length>1&&<p><a href={href(route.page,'Taiwan notice '+n.notice)}>View only notice {n.notice}</a></p>}
  </article>)}
  {view.rows.length===1&&<p><a href={href(route.page,twDdiRef)}>View both affected-import notices</a></p>}
  <details className="catalogue-reader"><summary>Audit Taiwan permit 029598 and the exact device identifier</summary>
   <p>Licence {permit.licenceAsFiled}. The register names <strong>{permit.applicant}</strong> as the licence applicant, business ID {permit.applicantBusinessId}, and {permit.manufacturer} as the listed manufacturer. The register does not identify the customs importer of record.</p>
   <p>Printed issue <time dateTime={permit.issued}>{permit.issued}</time>; printed expiry <time dateTime={permit.expiryAsPrinted}>{permit.expiryAsPrinted}</time>. The cancellation field is blank in the snapshot checked <time dateTime={permit.checkedOn}>{permit.checkedOn}</time>. This does not establish current authorization.</p>
   <ul>{permit.addresses.map(a=><li key={a.row}>{a.place}: register data row {a.row}; {a.qsd?'QSD '+a.qsd:'QSD field blank'}.</li>)}</ul>
   <p>Taiwan UDI data row {permit.basicDiOrdinal} ties this exact model and identifier to the licence. The two listed manufacturer addresses are not evidence of where any affected lot was made.</p>
   <p><a href={href('products',permit.licenceAsFiled,'snapshot')}>Read this exact licence in the Taiwan snapshot</a>.</p>
   <p><a href={permit.registerUrl} target="_blank" rel="noreferrer">Taiwan FDA licence dataset (new tab)</a>{' · '}
    <a href={permit.tudidUrl} target="_blank" rel="noreferrer">Taiwan UDI dataset (new tab)</a></p>
  </details>
  <p>These are not all Taiwan imports of this product. No route, border point, shipment date, pack size, or customs importer is given. They do not add a Shipment Details line or change any published total.</p>
  <p>{Object.entries(routeNames).filter(([p])=>p!==route.page).map(([p,label],i)=><span key={p}>{i?' · ':''}<a href={href(p as Route['page'])}>See this evidence in {label}</a></span>)}</p>
 </section>;
}
