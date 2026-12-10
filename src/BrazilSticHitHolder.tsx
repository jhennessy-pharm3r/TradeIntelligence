import {routeHref,type Route} from './model';
import {euSticHitHref} from './EuSticHitEvidence';
import {selectBrazilSticHitHolder} from './br-stic-hit-holder';
const date=new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
export function BrazilSticHitHolder({route}:{route:Route}){
 const a=selectBrazilSticHitHolder(route);
 if(!a)return null;
 const other=route.page==='products'?'regulation':'products';
 const next=routeHref({...route,page:other,q:a.id,jurisdiction:'BR',record:''});
 return <section className="ledger" aria-labelledby="br-stic-hit-holder">
  <p className="kicker">BRAZIL · REGISTRATION AND CATALOGUE</p>
  <h2 id="br-stic-hit-holder">STic Expert HIT: two catalogue sizes, one Brazilian registration</h2>
  <p>Anvisa’s register lists <strong>{a.holder}</strong> as the holder of <strong>{a.id}</strong> and <strong>{a.manufacturer}</strong> as the manufacturer. The record lists {a.process} and publication on <time dateTime={a.publishedAsShown}>{date.format(new Date(a.publishedAsShown+'T00:00:00Z'))}</time>.</p>
  <p>Stago Brasil’s catalogues list these two sizes under that same number. Listing the product in a catalogue is not the same as holding the Brazilian registration. This is not a live authorization or shipment check.</p>
  <ul>{a.packs.map(p=><li key={p.ref}>{p.name} · REF {p.ref} · {p.tests} tests</li>)}</ul>
  <details><summary>Sources and limits</summary>
   <p>The Anvisa export does not list the two REF codes. The two Stago Brasil catalogue editions supply that match. These sources do not prove current market status, shipments, an importer of record or a corporate relationship.</p>
   <ul><li><a href={a.registry.source} target="_blank" rel="noreferrer">Anvisa register export (CSV)</a> · record {a.registry.csvRecordWithHeaderAsOne.toLocaleString('en-US')} including the header</li>
    {a.catalogues.map(c=><li key={c.url}><a href={c.url} target="_blank" rel="noreferrer">{c.edition} (PDF p. {c.pdfPage})</a></li>)}</ul>
  </details>
  {route.jurisdiction==='BR'&&<p>EU device IDs: {a.packs.map(p=>p.ref).map(ref=><span key={ref}>{' '}<a href={euSticHitHref(ref)}>{ref}</a></span>)}</p>}
  <p><a href={next}>See this registration in {other==='products'?'Product 360':'Regulatory Exposure'}</a></p>
 </section>;
}
