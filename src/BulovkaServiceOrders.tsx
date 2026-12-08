import type {Route} from './model';
import data from './organization-procurement/czech-bulovka-orders.json' with {type:'json'};

const canonical=(value:string)=>value.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/\s+/g,' ');
const amount=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});

export function BulovkaServiceOrders({route}:{route:Route}){
  if(!['organization','products'].includes(route.page)||route.record||(route.jurisdiction&&route.jurisdiction!=='CZ'))return null;
  const q=canonical(route.q);
  const wholeHospital=[data.buyer,data.buyerId,'Bulovka',data.counterparty,data.counterpartyId].map(canonical).includes(q);
  const rows = q
    ? data.filings.filter(r=>wholeHospital||[r.version,r.native,r.reference,r.model].map(canonical).includes(q))
    : route.jurisdiction==='CZ'?data.filings:[];
  if(!rows.length)return null;
  return <section className="ledger" aria-labelledby="bulovka-service-orders">
    <p className="kicker">CZECHIA · SUPPORTING PROCUREMENT EVIDENCE</p>
    <h2 id="bulovka-service-orders">Bulovka analyzer repair and service orders</h2>
    <p>The Czech Register of Contracts names {data.buyer} and {data.counterparty}. The register names analyzer models, not Stago as a contracting party.</p>
    {rows.map(r=><article key={r.version} aria-labelledby={'bulovka-'+r.version}>
      <h3 id={'bulovka-'+r.version}>{r.model}: {r.order} order</h3>
      <p>Order {r.reference} · <strong>CZK {amount.format(r.filedCzkExcludingVat)} excluding VAT</strong></p>
      <p>Signed <time dateTime={r.concluded}>{r.concluded}</time> · published <time dateTime={r.published}>{r.published.slice(0,10)}</time></p>
      <p><a href={'https://smlouvy.gov.cz/smlouva/'+r.version} target="_blank" rel="noreferrer">Register filing {r.version} (new tab)</a></p>
    </article>)}
    <p>These are separate orders, not purchases of analyzers. They do not confirm completed work, payment, delivery, installation, shipments, or the number of devices. They are not included in published findings or downloads.</p>
  </section>;
}
