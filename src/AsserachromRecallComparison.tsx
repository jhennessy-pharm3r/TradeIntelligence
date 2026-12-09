import {routeHref,type Route} from './model';
import {asserachromRecallComparison,asserachromComparisonRoute,asserachromScope as s} from './asserachrom-recall-comparison';

export function AsserachromRecallComparison({route}:{route:Route}){
 const comparison=asserachromRecallComparison(route);
 if(!comparison)return null;
 return <section className="ledger" aria-labelledby="asserachrom-recall-sources">
  <p className="kicker">PRODUCT SAFETY · SUPPORTING EVIDENCE</p>
  <h2 id="asserachrom-recall-sources" tabIndex={-1}>Asserachrom HPIA: lot {s.lot} across three authorities</h2>
  <p>REF {s.ref}. The notices below concern the same lot. They are separate reports, not separate lots or shipment records.</p>
  {comparison.records.map(record=><article key={record.country} className="catalogue-reader" aria-labelledby={'asserachrom-'+record.country}>
   <h3 id={'asserachrom-'+record.country}>{record.name} · {record.reference}</h3>
   <p>{record.role} · posted <time dateTime={record.date}>{record.date}</time>. Match: {record.match}.</p>
   {record.country==='US'&&<p>The FDA records the firm’s initiation on <time dateTime={comparison.date}>{comparison.date}</time> and reports <strong>438 units in commerce in total</strong>, across 14 U.S. states and 12 countries outside the U.S. No quantities are given per market.</p>}
   {record.country==='DK'&&<p>Manufacturer notice {s.manufacturerAction}, dated <time dateTime="2025-12-05">2025-12-05</time>, prints the same base device identifier as the U.S. record: {s.di}.</p>}
   {record.country==='CA'&&<p>The authority lists December 15, 2025 as the recall date.</p>}
   <p><a href={record.url} target="_blank" rel="noreferrer">Open the {record.name} record (new tab)</a></p>
  </article>)}
  {route.jurisdiction&&<p><a href={routeHref(asserachromComparisonRoute())} data-finding-opener="asserachrom:country" data-finding-destination="asserachrom-recall-sources">Compare all three source records</a>.</p>}
  <p>This comparison adds no FDA product record and does not verify routes, quantities by country, or current recall status.</p>
 </section>;
}
