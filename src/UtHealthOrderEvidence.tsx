import {routeHref,type Route} from './model';
import type {utHealthOrderView} from './uthealth-stago-po';
import {ProcurementDate,ProcurementRecord} from './ProcurementRecord';

export function UtHealthOrderEvidence({route,view,onOpen}:{route:Route;view:NonNullable<ReturnType<typeof utHealthOrderView>>;
  onOpen:React.MouseEventHandler<HTMLAnchorElement>}){
  const order=view.mode==='scoped'?view.order:undefined;
  const entry=view.mode==='entry';
  return <section aria-labelledby="uthealth-order-title">
    <h3 id="uthealth-order-title">U.S. purchase-order evidence</h3>
    <p>One historical order line from a university purchase-order report. Search by PO number, printed item, approval date, or named buyer or vendor. This evidence is separate from published finding totals and downloads.</p>
    <p><a id={entry?'procurement-open-US':undefined} href={routeHref({...route,jurisdiction:entry?view.jurisdiction:''})} onClick={entry?onOpen:undefined}>
      {entry?'View U.S. purchase-order evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {!entry&&!order&&<p className="empty" role="status">No reviewed purchase-order line matches this search. This is not a check of other orders.</p>}
    {order&&<ProcurementRecord id="uthealth-order-line" title={`PO ${order.poNumberAsPrinted}, line ${order.lineNumber}`} fields={[
      {label:'Purchaser in the January 2024 report',value:order.buyerAsPrinted},
      {label:'Vendor as filed',value:order.supplierAsPrinted},
      {label:'Item description as printed',value:order.equipmentDescriptorAsPrinted},
      {label:'Quantity ordered on this line',value:`${order.orderedQuantity} units (${order.unitAsPrinted} in the report)`},
      {label:'Approval date on the order line',value:<ProcurementDate value={order.approvedOn}/>},
      {label:'Source location',value:`January 2024 PO Transparency Report, physical page ${order.source.physicalPage}, PO ${order.poNumberAsPrinted}, line ${order.lineNumber}`},
    ]} audit={{summary:'Audit original university report',captured:order.source.retrievedOnUtc,sha256:order.source.sha256,
      url:`${order.source.url}#page=${order.source.physicalPage}`,linkLabel:`Open original report, page ${order.source.physicalPage} (new tab)`}}>
      <p><strong>Excluded from ordered equipment:</strong> {order.excludedNonEquipmentLines.map(line=>`Line ${line.lineNumber} (${line.exclusion})`).join(' and ')}. Neither line is equipment.</p>
      <p>This approved order line records a quantity ordered, not goods received or delivered. It does not establish a catalogue reference, device identifier (DI), a match to another product record, sales, a site, shipment, authorization, or a current trading relationship.</p>
    </ProcurementRecord>}
  </section>;
}
