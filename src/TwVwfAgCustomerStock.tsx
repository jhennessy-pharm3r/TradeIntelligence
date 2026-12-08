import {routeHref,type Route} from './model';
import {selectTwVwfAgStock} from './tw-vwf-ag-customer-stock';

export function TwVwfAgCustomerStock({route}:{route:Route}){
 const n=selectTwVwfAgStock(route);
 if(!n)return null;
 const next=route.page==='products'?'regulation':'products';
 const target={...route,record:'',jurisdiction:'TW'};
 return <section className="ledger" aria-labelledby="tw-vwf-ag-stock">
  <p className="kicker">TAIWAN FDA · DATED CUSTOMER STOCK, NOT IMPORTS</p>
  <h2 id="tw-vwf-ag-stock">Taiwan FDA: STA Liatest VWF:Ag customer stock notice</h2>
  <p>Notice {n.id}, published <time dateTime={n.date}>{n.date}</time>, names REF {n.ref} with the STA-R and STA-R Evolution configurations. This is the antigen assay, not VWF:CB REF 00239 or VWF:RCo REF 01191.</p>
  <p><strong>One kit was reported with a customer</strong> at the time of the notice. The authority did not name the customer or give an import total, customs role, destination, delivery date, or shipment route.</p>
  <details><summary>Original notice and later licence evidence</summary>
   <p><a href={n.pdf} target="_blank" rel="noreferrer">Open Taiwan FDA original PDF, page 1 (new tab)</a> · <a href={n.notice} target="_blank" rel="noreferrer">Open notice index entry (new tab)</a>.</p>
   <p>The original prints REF {n.ref} and permit {n.licence}, but does not print a device identifier. The later Taiwan register matches {n.basicDiLater} at UDI row {n.udiRow}, with licence rows {n.registryRows.join(' and ')}. That later record does not determine the licence status in 2013 or today.</p>
   <p><a href={routeHref({...target,page:'products',q:n.licence,twRegister:'snapshot'})}>Read the later filed Taiwan licence</a>.</p>
  </details>
  <p><a href={routeHref({...target,page:next,q:n.q,twRegister:undefined})}>Open this notice in {next==='regulation'?'Regulatory Exposure':'Product 360'}</a>.</p>
 </section>;
}
