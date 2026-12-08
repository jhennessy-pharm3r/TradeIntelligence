import type {Route} from './model';
import {selectSpainCoagulation} from './organization-procurement/spain-coagulation';

const money=(cents:number)=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(cents/100);
const date=(day:string)=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z'));

export function SpainCoagulationContracts({route}:{route:Route}){
  const rows=selectSpainCoagulation(route);
  if(!rows.length)return null;
  return <section className="ledger" aria-labelledby="es-coagulation-contracts">
    <p className="kicker">SPAIN · SUPPORTING PROCUREMENT EVIDENCE</p>
    <h2 id="es-coagulation-contracts">Spanish hospital coagulation contracts</h2>
    <p>These records name Stago as supplier for the contracts shown. They do not identify an analyzer model or verify delivery, installation, payment or import.</p>
    {rows.map(c=><article key={c.key} aria-labelledby={'es-supply-'+c.key}>
      <h3 id={'es-supply-'+c.key}>{c.name}: lot {c.lot}</h3>
      <p><strong>{c.supplier}</strong> (supplier ID {c.supplierNif}). Tender {c.tender}; contract {c.contract}{'local' in c?', local reference '+c.local:''}. Formalized <time dateTime={c.signed}>{date(c.signed)}</time>.</p>
      <p>Initial term: <time dateTime={c.start}>{date(c.start)}</time> to <time dateTime={c.end}>{date(c.end)}</time>. Contract lot amount: <strong>{money(c.netCents)} before VAT</strong> ({money(c.grossCents)} including VAT).</p>
      {'extension' in c?<><p>The September extension keeps the same lot for <time dateTime={c.extension.start}>{date(c.extension.start)}</time> to <time dateTime={c.extension.end}>{date(c.extension.end)}</time>. The signed approval gives {money(c.extension.netCents)} before VAT; the portal lists {money(c.extension.portalNetCents)}. Both give {money(c.extension.grossCents)} including VAT. The extension is not a new award.</p>
      <p>The tender specifies {c.requirementCount} analyzers, not {c.requirementCount} verified purchases. The portal contract suffix does not change the tender lot number.</p></>:<>
      <p>The signed total includes {money(c.supplyNetCents)} for supplies and {money(c.rentalNetCents)} for equipment rental, both before VAT. The contract does not give the hospital an option to buy the equipment.</p>
      <p>The regional register gives {money(c.regionalGrossCents)} including VAT for the same contract. The {money(c.regionalGrossCents-c.grossCents)} difference from the signed amount remains unexplained.</p></>}
      <details className="catalogue-reader"><summary>Original procurement sources</summary>
      <ul>{c.sources.map(s=><li key={s.href}><a href={s.href} target="_blank" rel="noreferrer">{s.label}</a></li>)}</ul></details>
    </article>)}
  </section>;
}
