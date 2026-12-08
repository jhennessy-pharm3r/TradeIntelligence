import type {Route} from './model';
import {routeHref} from './model';
import {brazilOtherRegister} from './brazil-anvisa-other-register';

export function BrazilOtherRegister({route}:{route:Route}){
 const view=brazilOtherRegister(route);
 if(!view||!view.registrations.length)return null;
 return <section className="ledger" aria-labelledby="br-other-registration-title">
   <p className="kicker">BRAZIL · SUPPORTING SOURCE EVIDENCE</p>
   <h2 id="br-other-registration-title">Other Brazilian registrations filed under Stago Brasil</h2>
   <p>The dated Anvisa file names <strong>{view.holder}</strong> as holder. These registrations are separate from the 11 hemostasis instrument registrations in the same holder cohort.</p>
   <p>Showing {view.registrations.length} of {view.total} registration numbers in this group. The source has {view.sourceRows} rows for these {view.total} numbers because some numbers list multiple legal-manufacturer rows. They are not additional products, facilities or market authorizations.</p>
   <details className="catalogue-reader" open={route.q.trim()?true:undefined}>
    <summary>Browse the {view.registrations.length} matching {view.registrations.length===1?'registration':'registrations'}</summary>
    {view.registrations.map(r=><article key={r.key} aria-labelledby={'br-other-'+r.key}>
     <h3 id={'br-other-'+r.key}>{r.label} · registration {r.key}</h3>
     <p>{r.technical} · Registration publication <time dateTime={r.publication}>{r.publicationPrinted}</time> (day/month/year).</p>
     <ul>{r.sourceRows.map(row=><li key={row.line}>Legal manufacturer: {row.legalManufacturer??'not stated on this row'} · Reported manufacturer country: {row.reportedCountry??'not stated on this row'} · CSV physical line {row.line}</li>)}</ul>
     {route.q.trim()!==r.key&&<p><a href={routeHref({...route,q:r.key})}>Show only registration {r.key}</a></p>}
    </article>)}
   </details>
   <details className="catalogue-reader"><summary>Source and date details</summary>
    <p>CSV refresh field: {view.latest} (month/day/year; timezone not stated). This is separate from registration publication.</p>
    <p><a href={view.url} target="_blank" rel="noreferrer">Open Anvisa source CSV (new tab)</a> · <a href={view.dictionaryUrl} target="_blank" rel="noreferrer">Open Anvisa field dictionary (new tab)</a></p>
    <p>Original CSV SHA-256: <code style={{overflowWrap:'anywhere'}}>{view.sha256}</code>.</p>
   </details>
   <p>Supporting register only: no evidence of current authorization, imports or manufacturing locations. Published totals and standard downloads are unchanged.</p>
  </section>;
}
