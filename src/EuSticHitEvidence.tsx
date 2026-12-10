import {routeHref,type Route} from './model';
import audit from '../lanes/d-i-eu-milenia-stic-20261210/receipt.json';

const norm=(s:string)=>s.normalize('NFKC').replace(/[®™]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
const byCode=new Set(audit.stagoBrochure.catalogueReferences);
const isPrimaryView=(route:Route)=>!route.record&&!route.jurisdiction&&(route.page==='products'||route.page==='regulation');
function select(route:Route){
 if(!isPrimaryView(route))return [];
 const q=norm(route.q);
 if(!q)return [];
 return audit.euRows.filter(r=>q==='stic expert hit eudamed'||q==='stic expert hit'||[r.DEVICE_NAME,r.TRADE_NAME,r.REFERENCE,r.PRIMARY_DI,r.BASIC_UDI].some(v=>Boolean(v)&&norm(v)===q));
}
export function euSticHitHref(ref='stic expert hit eudamed'){
 return routeHref({page:'products',q:ref,jurisdiction:'',record:''});
}
export function EuSticHitEvidence({route}:{route:Route}){
 const rows=select(route);
 if(!rows.length)return null;
 const stago=rows.filter(r=>byCode.has(r.REFERENCE)),milenia=rows.filter(r=>!byCode.has(r.REFERENCE));
 const parts=[{id:'eu-stic-stago-codes',title:'Exact Stago catalogue references',items:stago},{id:'eu-stic-mq-codes',title:'Separate Milenia MQ references',items:milenia}];
 return <section className="ledger" aria-labelledby="eu-stic-hit">
  <p className="kicker">EU DEVICE REGISTRY · SUPPORTING EVIDENCE</p>
  <h2 id="eu-stic-hit">STic Expert HIT device identifiers in EUDAMED</h2>
  <p>The December 9, 2026 extract links three exact Stago catalogue references to three device IDs. It lists two different device IDs under Milenia’s MQ references. Milenia Biotec GmbH is the manufacturer named in the registry; the source does not establish that the two code sets identify identical packs.</p>
  {parts.filter(x=>x.items.length).map(x=><section key={x.id} aria-labelledby={x.id}>
   <h3 id={x.id}>{x.title}</h3>
   <ul className="records">{x.items.map(r=><li key={r.UDI_DI_DATA_ULID}><article aria-label={'EU reference '+r.REFERENCE}>
    <h4>{r.DEVICE_NAME} · {r.REFERENCE}</h4>
    <dl><dt>Trade name as filed</dt><dd>{r.TRADE_NAME||'Not supplied'}</dd><dt>Manufacturer as filed</dt><dd>{r.MF_NAME} · {r.MF_SRN}</dd><dt>Primary device ID</dt><dd>{r.PRIMARY_DI}</dd><dt>Basic device ID as filed</dt><dd>{r.BASIC_UDI}</dd><dt>Filed version</dt><dd>{r.VERSION_NUMBER}</dd><dt>EU source row ID</dt><dd>{r.UDI_DI_DATA_ULID}</dd></dl>
    {byCode.has(r.REFERENCE)&&<p><a href={routeHref({page:'products',q:r.REFERENCE,jurisdiction:'MY',record:''})}>Open Malaysian registration evidence for {r.REFERENCE}</a>
      {r.REFERENCE!=='01513'&&<> · <a href={routeHref({page:'products',q:r.REFERENCE,jurisdiction:'BR',record:''})}>Open Brazilian registration evidence for {r.REFERENCE}</a></>}</p>}
   </article></li>)}</ul>
  </section>)}
  <details><summary>Original sources and scope</summary>
   <ul>
    <li><a href={audit.archive.url} target="_blank" rel="noreferrer">European Commission extract (large download)</a></li>
    <li><a href={audit.stagoBrochure.url} target="_blank" rel="noreferrer">Stago UK catalogue references, PDF page 2</a></li>
    {audit.mileniaPages.map(p=><li key={p.reference}><a href={p.url} target="_blank" rel="noreferrer">Milenia listing for {p.reference}</a></li>)}
   </ul>
   <p>A matching catalogue reference does not establish equivalent country authorization, current market availability, a group ownership relationship, or a shipment.</p>
  </details>
 </section>;
}
