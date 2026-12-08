import type {Route} from './model';
import {selectHistoricalSpainAwards} from './organization-procurement/spain-historical-awards';

const amount=(cents:number)=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(cents/100);
const date=(day:string)=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z'));
export function SpainHistoricalProcurement({route}:{route:Route}){
  const rows=selectHistoricalSpainAwards(route);
  if(!rows.length)return null;
  return <section className="ledger" aria-labelledby="es-historical-procurement">
    <p className="kicker">SPAIN · DATED PROCUREMENT EVIDENCE</p>
    <h2 id="es-historical-procurement">Historical Spanish hospital and laboratory awards</h2>
    <p>These notices identify the awardee for each dated lot. They do not verify payments, particular devices, shipments, or delivery.</p>
    {rows.map(a=><article key={a.key} aria-labelledby={'es-historic-'+a.key}>
      <h3 id={'es-historic-'+a.key}>{a.buyer}: lot {a.lot}</h3>
      <p>{a.title}. <strong>{a.supplier}</strong>{a.nif?' (supplier ID '+a.nif+')':''}. File {a.caseRef}{a.contract?', contract '+a.contract:''}.</p>
      <p>Awarded <time dateTime={a.awarded}>{date(a.awarded)}</time>; formalized <time dateTime={a.formalized}>{date(a.formalized)}</time>. Spanish gazette published <time dateTime={a.published}>{date(a.published)}</time>.</p>
      <p>{a.netCents===a.grossCents&&a.netCents!==undefined
        ?<>The notice lists <strong>{amount(a.netCents)}</strong> both before and including tax.</>
        :<>Lot award: <strong>{a.netCents!==undefined?amount(a.netCents)+' before VAT':amount(a.grossCents!)+' including VAT'}</strong>{a.netCents!==undefined&&a.grossCents!==undefined?' ('+amount(a.grossCents)+' including VAT)':''}.</>}</p>
      {a.notes.map(n=><p key={n}>{n}</p>)}
      <details className="catalogue-reader"><summary>Original procurement sources</summary>
        <ul>{a.sources.map(s=><li key={s.href}><a href={s.href} target="_blank" rel="noreferrer">{s.label}</a></li>)}</ul>
      </details>
    </article>)}
  </section>;
}
