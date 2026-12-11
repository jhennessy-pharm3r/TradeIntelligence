import {routeHref,type Route} from './model';
import {selectTwAdditionalImportNotices,twAdditionalImportNotices} from './tw-additional-import-notices';
import {twDdiJurisdiction} from './tw-ddi-affected-imports';
import {ColombiaHistoricalVwfLot,TwArchivedVwfCrossCheck} from './TwArchivedLotCrossCheck';

const workspaces={trade:'Trade',products:'Product 360',regulation:'Regulatory Exposure'} as const;
const outward=(url:string,label:string)=><a href={url} target="_blank" rel="noreferrer">{label} (new tab)</a>;
export function TwAdditionalImportNotices({route}:{route:Route}){
 const rows=selectTwAdditionalImportNotices(route);
 const href=(page:Route['page'],q:string,twRegister?:Route['twRegister'])=>routeHref({...route,page,q,record:'',jurisdiction:twDdiJurisdiction,twRegister});
 if(!rows.length){
  if(route.page!=='trade'||route.record||route.q||(route.jurisdiction&&route.jurisdiction!==twDdiJurisdiction))return <ColombiaHistoricalVwfLot route={route}/>;
  return <aside className="catalogue-reader" aria-label="Other Taiwan FDA affected-import notices">
   <details><summary>Other Taiwan FDA affected-import notices</summary>
    <p>Three separate local actions. Reports use different units and do not describe shipments.</p>
    <ul>{twAdditionalImportNotices.map(n=><li key={n.id}><a href={href('trade','Taiwan notice '+n.id)}>{n.label} · REF {n.ref}</a></li>)}</ul>
   </details>
  </aside>;
 }
 return <section className="ledger" aria-labelledby="tw-other-imports-title">
  <p className="kicker">TAIWAN FDA · AFFECTED IMPORTS, NOT SHIPMENTS</p>
  <h2 id="tw-other-imports-title" tabIndex={-1}>Taiwan affected-import evidence by notice</h2>
  {rows.map(n=><article className="catalogue-reader" key={n.id} aria-labelledby={'tw-add-import-'+n.id}>
   <h3 id={'tw-add-import-'+n.id}>{n.label} · {n.kind}</h3>
   <p><strong>{n.count} {n.unit} reported imported</strong> · REF {n.ref} · {n.lots.length===1?'lot':'lots'} {n.lots.join(' and ')} · published <time dateTime={n.date}>{n.date}</time>.</p>
   <p>{n.action}</p>
   <details><summary>Identity, permit and original evidence</summary>
    <p>{n.diAsFiled?'Basic DI printed in the notice':'Basic DI from later UDI snapshot'}: {n.di}. {n.match}</p>
    <ul>
     <li>{outward(n.url,'Taiwan FDA notice '+n.id)}</li>
     <li>{outward(n.pdf,'Exact Taiwan FDA PDF, page 1')}</li>
     <li><a href={href('products',n.permit,'snapshot')}>Read the separately filed Taiwan licence</a></li>
    </ul>
   </details>
   <details><summary>Compare exact product evidence in another jurisdiction</summary>
    <p>{n.compare.limit} {outward(n.compare.url,n.compare.label)}.</p>
   </details>
   <TwArchivedVwfCrossCheck route={route} noticeId={n.id}/>
   <p>{Object.entries(workspaces).filter(([p])=>p!==route.page).map(([p,label],i)=><span key={p}>{i?' · ':''}<a href={href(p as Route['page'],'Taiwan notice '+n.id)}>See notice {n.id} in {label}</a></span>)}</p>
  </article>)}
  <p>Notice-level quantities do not establish current authorization, all imports, importer of record, ship dates, routes, or per-lot quantities. They do not add a Shipment Details line or change published totals.</p>
 </section>;
}
