import {routeHref,type Route} from './model';
import {euSticHitHref} from './EuSticHitEvidence';
import {selectMalaysiaSticHit} from './my-stic-hit-scope';

export function MalaysiaSticHitScope({route}:{route:Route}){
 const records=selectMalaysiaSticHit(route);
 if(!records.length)return null;
 const other=route.page==='products'?'regulation':'products';
 return <section className="ledger" aria-labelledby="my-stic-hit">
  <p className="kicker">MALAYSIA · REGISTER ENTRIES</p>
  <h2 id="my-stic-hit">STic Expert HIT registrations in Malaysia</h2>
  <p>The two test sizes and the control have different Malaysian registration scopes. This does not verify shipments, purchases or the same roles in another country.</p>
  {records.map(r=><article key={r.id} aria-labelledby={r.id}>
   <h3 id={r.id}>{r.id} · {r.groupAsShown==='FAMILY'?'Test family':'Separate control'}</h3>
   <p>Authorized representative: {r.authorizedRepresentative}. The register prints a term from <time dateTime={r.from}>{r.from}</time> to <time dateTime={r.through}>{r.through}</time>.</p>
   <ul>{r.rows.map(row=><li key={row.row}>{row.name} · {row.ref?'REF '+row.ref:'no identifier shown'}</li>)}</ul>
   {route.jurisdiction==='MY'&&<p>EU device IDs: {r.rows.flatMap(row=>row.ref?[row.ref]:[]).map(ref=><span key={ref}>{' '}<a href={euSticHitHref(ref)}>{ref}</a></span>)}</p>}
   <p><a href={r.source} target="_blank" rel="noreferrer">Original Malaysian register entry</a>{' · '}<a href={routeHref({...route,page:other,q:r.id,jurisdiction:'MY',record:''})}>See this entry in {other==='products'?'Product 360':'Regulatory Exposure'}</a></p>
  </article>)}
 </section>;
}
