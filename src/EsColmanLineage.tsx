import {routeHref,type Route} from './model';
import {madridColmanSheet,madridRepresentativeEntries,selectMadridColman} from './es-colman-lineage';

export function EsColmanLineage({route}:{route:Route}){
 const rows=selectMadridColman(route);
 if(!rows.length)return null;
 return <section className="catalogue-reader" aria-labelledby="es-colman-heading">
  <h3 id="es-colman-heading">Madrid 2011: from Colman Business SL to Diagnostica Stago SL</h3>
  <p>One corporate history on Madrid sheet <strong>{madridColmanSheet}</strong>, not three companies. Recorded and publication dates are different; neither is labelled here as the legal-effect date.</p>
  {rows.map(e=><article key={e.id} aria-labelledby={'es-colman-'+e.id}>
    <h4 id={'es-colman-'+e.id}>{e.label}</h4>
    <p>{e.facts}</p>
    <p>Recorded <time dateTime={e.recorded}>{e.recorded}</time> · published <time dateTime={e.published}>{e.published}</time> · notice {e.id}, I/A {e.entry}.</p>
    <details><summary>Audit Madrid notice {e.id}</summary>
      <p>Printed page {e.printed}, PDF page {e.page}{'continues' in e?' (continues on page '+e.continues+')':''}.</p>
      <p><a href={e.href} target="_blank" rel="noreferrer">Open official gazette notice {e.id} (new tab)</a></p>
    </details>
  </article>)}
  <p>{rows.length===1?<a href={routeHref({...route,q:madridColmanSheet})}>View all three Madrid filings</a>:null}</p>
  {rows.length===3&&<details><summary>Five later Madrid representative appointments</summary>
    <p>These five filings, I/A 5 through 9, name representatives under the new legal name. None records a shareholder change or move to Barcelona.</p>
    <ul>{madridRepresentativeEntries.map(e=><li key={e.id}>I/A {e.entry}: recorded <time dateTime={e.recorded}>{e.recorded}</time>, published <time dateTime={e.published}>{e.published}</time>; <a href={e.href} target="_blank" rel="noreferrer">notice {e.id}, page {e.page} (new tab)</a>.</li>)}</ul>
  </details>}
  <p>The later Barcelona notices use the renamed company on a different sheet, H B 414823. Similar names and filing details are not an explicit transfer or shared tax ID; the sheets remain separate. These notices do not establish current ownership, a facility, supplier ID, shipments or imports.</p>
  <p><a href="https://www.boe.es" target="_blank" rel="noreferrer">Basado en datos de la Agencia Estatal Boletín Oficial del Estado</a>.</p>
 </section>;
}
