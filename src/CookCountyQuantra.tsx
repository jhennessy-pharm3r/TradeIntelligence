import type {Route} from './model';
import evidence from './organization-procurement/cook-county-quantra.json' with {type:'json'};

const normalize=(v:string)=>v.trim().toLowerCase().replace(/[.,]/g,'').replace(/\s+/g,' ');
const {approval,equipmentPayment:payment}=evidence;
const matched=new Set([evidence.contractId,evidence.buyer,evidence.hospital,evidence.productFamily,'Cook County','Stroger Hospital',payment.purchaseOrder,payment.check].map(normalize));
const amount=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});

export function CookCountyQuantra({route}:{route:Route}){
  if(!['organization','products'].includes(route.page)||route.record||(route.jurisdiction&&route.jurisdiction!=='US')||!matched.has(normalize(route.q)))return null;
  return <section className="ledger" aria-labelledby="cook-county-quantra-title">
    <p className="kicker">UNITED STATES · SUPPORTING PROCUREMENT EVIDENCE</p>
    <h2 id="cook-county-quantra-title">Cook County: Quantra approval and equipment payment</h2>
    <p>{evidence.buyer} approved a contract request for {evidence.hospital} on <time dateTime={approval.date}>January 24, 2025</time>. Request {evidence.contractId} named {approval.supplierAsNamed} and covered {approval.proposedAnalyzers} proposed Quantra analyzers, accessories and three years of supplies, up to <strong>{amount.format(approval.ceilingUsd)}</strong>.</p>
    <p>Cook County records a separate <strong>{amount.format(payment.amountUsd)} equipment payment</strong> issued to {payment.payeeAsNamed} on <time dateTime={payment.date}>October 7, 2025</time>. The invoice register puts purchase order {payment.purchaseOrder} and invoice {payment.invoice} under the same contract number. The check register confirms the amount on check {payment.check}.</p>
    <details>
      <summary>Original records: approval, invoice and check</summary>
      <ul>
        <li><a href={approval.url} target="_blank" rel="noreferrer">Stamped board approval (new tab)</a> · PDF page 11, request 4</li>
        <li><a href={payment.invoiceRegisterUrl} target="_blank" rel="noreferrer">Invoice register record (new tab)</a> · contract {evidence.contractId}, invoice {payment.invoice}</li>
        <li><a href={payment.checkRegisterUrl} target="_blank" rel="noreferrer">Check register record (new tab)</a> · check {payment.check}</li>
      </ul>
    </details>
    <p>The payment is not the full approval amount. The sources do not establish how many units were delivered or installed, any cartridge identifiers, or an import or shipment. This evidence does not change published counts or downloads.</p>
  </section>;
}
