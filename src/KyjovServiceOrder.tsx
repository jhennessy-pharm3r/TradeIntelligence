import type {Route} from './model';
import order from './organization-procurement/czech-kyjov-service-order.json' with {type:'json'};

const normalize=(q:string)=>q.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/\s+/g,' ');
const keys=new Set([order.version,order.contractId,order.orderReference,order.buyer,order.buyerId,
  order.supplier,order.supplierId,order.model,'STA Compact Max 3'].map(normalize));
export function selectKyjovServiceOrder(route:Route){
  if(!['organization','products'].includes(route.page)||route.record||(route.jurisdiction&&route.jurisdiction!=='CZ'))return null;
  const q=normalize(route.q);
  return keys.has(q)||(!q&&route.jurisdiction==='CZ')?order:null;
}
export function KyjovServiceOrder({route}:{route:Route}){
  const row=selectKyjovServiceOrder(route);
  if(!row)return null;
  const value=new Intl.NumberFormat('en',{minimumFractionDigits:2,maximumFractionDigits:2}).format(row.valueCzkExcludingVat);
  return <section className="ledger" aria-labelledby="kyjov-service-order">
    <p className="kicker">CZECHIA · SUPPORTING PROCUREMENT EVIDENCE</p>
    <h2 id="kyjov-service-order">Kyjov: {row.model} service order</h2>
    <p><strong>{row.buyer}</strong> placed an order with <strong>{row.supplier}</strong> for repair followed by a safety check. The Czech contract register records the agreement on <time dateTime={row.concluded}>{row.concluded}</time>.</p>
    <p>Reported order value: <strong>CZK {value} excluding VAT</strong>. This is not a record of payment, completed work, an analyzer purchase or an import. This supporting record is outside published findings and downloads.</p>
    <details>
      <summary>Order identifiers and original source</summary>
      <dl>
        <dt>Buyer organization ID</dt><dd>{row.buyerId}</dd>
        <dt>Supplier organization ID</dt><dd>{row.supplierId}</dd>
        <dt>Order reference</dt><dd>{row.orderReference}</dd>
        <dt>Contract and version</dt><dd>{row.contractId} / {row.version}</dd>
        <dt>Published as filed</dt><dd><time dateTime={row.published}>{row.published}</time></dd>
      </dl>
      <p>The filed subject names the instrument but supplies no catalogue reference or device identifier. The order does not establish a current supplier relationship or where the work was performed.</p>
      <p><a href={row.record} target="_blank" rel="noreferrer">Official register record (new tab)</a> · <a href={row.terms} target="_blank" rel="noreferrer">Publisher's open-data terms (new tab)</a>.</p>
    </details>
  </section>;
}
