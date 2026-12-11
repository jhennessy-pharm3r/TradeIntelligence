import {routeHref,type Route} from './model';
import ddiComparison from './tw-europe-ddi-comparison.json' with {type:'json'};
import {TwArchivedDdiCrossCheck} from './TwArchivedLotCrossCheck';
import {selectTwDdiAffectedImports,twDdiJurisdiction,twDdiPermit,twDdiPermitCompanion as permit,twDdiRef,twDdiUdi} from './tw-ddi-affected-imports';

const iso=(value:string)=>'20'+value.slice(0,2)+'-'+value.slice(2,4)+'-'+value.slice(4,6);
const routeNames={products:'Product 360',trade:'Trade',regulation:'Regulatory Exposure'} as const;
const br=ddiComparison.brazil;
const brExact=new Set([ddiComparison.ref,ddiComparison.udiDi,br.registration,br.alert,'anvisa alert 5172','sta-liatest d-di plus','sta liatest d-di plus']);
function BrazilDdiFieldAlert({route}:{route:Route}){
 if(route.jurisdiction!=='BR'||route.record||!['products','regulation'].includes(route.page)||!brExact.has(route.q.trim().toLowerCase().replace(/\s+/g,' ')))return null;
 const taiwan=routeHref({...route,q:'Taiwan notice '+ddiComparison.taiwanNotice,jurisdiction:twDdiJurisdiction,record:'',twRegister:undefined});
 return <section className="ledger" aria-labelledby="br-ddi-alert-5172">
  <p className="kicker">BRAZIL · FIELD SAFETY ALERT, NOT SHIPMENT DATA</p>
  <h2 id="br-ddi-alert-5172" tabIndex={-1}>Anvisa alert 5172: STA-LIATEST D-DI Plus</h2>
  <p>REF {ddiComparison.ref} · Brazilian registration {br.registration}. The alert names {br.holder} as the registration holder and responsible for the field action, and {br.manufacturer} as the manufacturer. It does not identify a customs importer of record or verify current authorization.</p>
  <p>The manufacturer’s letter lists {br.broadLetterAppendixLots} lots. Anvisa’s affected-product attachment lists three distinct lots: <strong>{br.attachmentLots.join(', ')}</strong>. Only lot {br.sharedTaiwanLots[0]} also appears in Taiwan’s 2026 notice. Repeated attachment rows are not quantities.</p>
  <details><summary>Brazilian source and reported distribution</summary>
   <p>Published <time dateTime={br.published}>{br.published}</time>; notification received <time dateTime={br.received}>{br.received}</time>. The company reported these states and federal district for the product: {br.reportedRegions.join('; ')}. The alert does not assign lots to individual locations or give quantities or shipping routes.</p>
   <p><a href={br.alertUrl} target="_blank" rel="noreferrer">Anvisa alert 5172 and its two attachments (new tab)</a>.</p>
  </details>
  <p><a href={taiwan} data-finding-opener="ddi:taiwan" data-finding-destination="tw-ddi-affected-imports">Compare with Taiwan notice {ddiComparison.taiwanNotice}</a>.</p>
 </section>;
}

export function TwDdiAffectedImports({route}:{route:Route}){
 const view=selectTwDdiAffectedImports(route);
 if(!view)return <BrazilDdiFieldAlert route={route}/>;
 const href=(page:Route['page'],q=route.q,twRegister?:Route['twRegister'])=>routeHref({...route,page,q,record:'',jurisdiction:twDdiJurisdiction,twRegister});
 if(view.kind==='entry')return <aside className="evidence-panel" aria-label="Taiwan import evidence">
  <strong>Taiwan FDA reported affected imports for one Stago product.</strong>{' '}
  <a href={href('trade',twDdiRef)}>Open the two reports for REF {twDdiRef}</a>.
 </aside>;
 return <section className="ledger" aria-labelledby="tw-ddi-affected-imports">
  <p className="kicker">TAIWAN FDA · AFFECTED IMPORT AGGREGATES, NOT SHIPMENTS</p>
  <h2 id="tw-ddi-affected-imports" tabIndex={-1}>Taiwan FDA affected imports: STA-LIATEST D-DI Plus</h2>
  <p>REF <strong>{twDdiRef}</strong> · UDI-DI {twDdiUdi}. Both notices cite Taiwan permit {twDdiPermit}; neither verifies its current status.</p>
  {view.rows.map(n=><article className="catalogue-reader" aria-labelledby={'tw-ddi-'+n.notice} key={n.notice}>
   <h3 id={'tw-ddi-'+n.notice}>{n.action} · {n.published.slice(0,4)}</h3>
   <p><strong>{n.units} affected units reported imported</strong> across lots {n.lots.join(' and ')}. The authority does not give a count for each lot.</p>
   <p>Published <time dateTime={n.published}>{n.published}</time> · last maintained <time dateTime={n.maintained}>{n.maintained}</time>.</p>
   <details><summary>Action and original source</summary>
    <p>{n.localAction} The notices name 成信新貿易股份有限公司 for the local action, not as the customs importer of record.</p>
    <p><a href={n.url} target="_blank" rel="noreferrer">Original Taiwan FDA notice {n.notice} (new tab)</a></p>
   </details>
   <TwArchivedDdiCrossCheck noticeId={n.notice}/>
   {n.notice===ddiComparison.taiwanNotice&&<details data-restore-finding-disclosure><summary>Compare the matching lots in Switzerland and Denmark</summary>
    <p>Both regulators host Stago notice {ddiComparison.manufacturerReference}. Its nine listed lots share REF {ddiComparison.ref} and UDI-DI {ddiComparison.udiDi}. The two Taiwan lots match that list. The {n.units} units were reported by Taiwan only, for the two lots together.</p>
    <ul>{ddiComparison.lots.map(lot=><li key={lot.lot}>Lot {lot.lot} · expiry <time dateTime={iso(lot.expiry)}>{iso(lot.expiry)}</time>{lot.listedInTaiwan2026?' · matched in Taiwan notice '+n.notice:''}</li>)}</ul>
    <p>{ddiComparison.sources.map((source,i)=><span key={source.country}>{i?' · ':''}<a href={source.url} target="_blank" rel="noreferrer">{source.country} source, page {source.page} (new tab)</a></span>)}</p>
    <p>The two European copies are one manufacturer notice, not two shipment records. They do not provide counts for either market, a shipping route, or a customs importer.</p>
    <p><a href={routeHref({...route,page:'regulation',q:br.registration,record:'',jurisdiction:'BR',twRegister:undefined})} data-finding-opener="ddi:brazil" data-finding-destination="br-ddi-alert-5172">Compare Anvisa alert {br.alert}</a>. Its affected-product attachment shares lot {br.sharedTaiwanLots[0]} with this Taiwan notice; it does not verify quantities or a shipping route.</p>
   </details>}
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
