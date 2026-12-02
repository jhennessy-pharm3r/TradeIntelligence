import {routeHref,type Route} from './model';
import {utHealthOrderView} from './uthealth-stago-po';

export function UtHealthOrderEvidence({route}:{route:Route}){
  const view=utHealthOrderView(route);
  if(!view)return null;
  const order=view.mode==='scoped'?view.order:undefined;
  const entry=view.mode==='entry';
  return <section className="ledger" aria-labelledby="uthealth-order-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE</p>
    <h2 id="uthealth-order-title">U.S. purchase-order evidence</h2>
    <p>One historical order line from a university purchase-order report. Search by PO number, printed item, approval date, or named buyer or vendor. This evidence is separate from published finding totals and downloads.</p>
    <p><a href={routeHref({...route,jurisdiction:entry?view.jurisdiction:''})}>
      {entry?'View U.S. purchase-order evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {!entry&&!order&&<p className="empty" role="status">No reviewed purchase-order line matches this search. This is not a check of other orders.</p>}
    {order&&<article className="catalogue-reader" aria-labelledby="uthealth-order-line">
      <h3 id="uthealth-order-line">PO {order.poNumberAsPrinted}, line {order.lineNumber}</h3>
      <dl>
        <dt>Purchaser in the January 2024 report</dt><dd>{order.buyerAsPrinted}</dd>
        <dt>Vendor as filed</dt><dd>{order.supplierAsPrinted}</dd>
        <dt>Item description as printed</dt><dd>{order.equipmentDescriptorAsPrinted}</dd>
        <dt>Quantity ordered on this line</dt><dd>{order.orderedQuantity} units ({order.unitAsPrinted} in the report)</dd>
        <dt>Approval date on the order line</dt><dd><time dateTime={order.approvedOn}>{order.approvedOn}</time></dd>
        <dt>Source location</dt><dd>January 2024 PO Transparency Report, physical page {order.source.physicalPage}, PO {order.poNumberAsPrinted}, line {order.lineNumber}</dd>
      </dl>
      <p><strong>Excluded from ordered equipment:</strong> {order.excludedNonEquipmentLines.map(line=>`Line ${line.lineNumber} (${line.exclusion})`).join(' and ')}. Neither line is equipment.</p>
      <p>This approved order line records a quantity ordered, not goods received or delivered. It does not establish a catalogue reference, device identifier (DI), a match to another product record, sales, a site, shipment, authorization, or a current trading relationship.</p>
      <details>
        <summary>Audit original university report</summary>
        <p>Original checked on <time dateTime={order.source.retrievedOnUtc}>{order.source.retrievedOnUtc}</time>. Capture SHA-256: <code>{order.source.sha256}</code>.</p>
        <a href={`${order.source.url}#page=${order.source.physicalPage}`} target="_blank" rel="noreferrer">Open original report, page {order.source.physicalPage} (new tab)</a>
      </details>
    </article>}
  </section>;
}
