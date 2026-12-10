import type {Route} from './model';
import witness from '../lanes/d-i-fda-k263879-20261210/receipt.json';

const decision=witness.acceptedDecision;
const normalize=(s:string)=>s.trim().toLowerCase().replace(/®/g,'').replace(/\s+/g,' ');
const terms=new Set([normalize(decision.k_number),normalize(decision.device_name)]);
export function FdaK263879DecisionEvidence({route,href}:{route:Route;href:(target:Route)=>string}){
 if(route.page!=='products'||route.record||(route.jurisdiction&&route.jurisdiction!=='US')||!terms.has(normalize(route.q)))return null;
 return <section className="ledger" aria-labelledby="fda-k263879-exact-title">
  <p className="kicker">U.S. FDA DECISION · SUPPORTING EVIDENCE</p>
  <h2 id="fda-k263879-exact-title">FDA decision K263879</h2>
  <dl>
   <dt>Device name as filed</dt><dd>{decision.device_name}</dd>
   <dt>Applicant as filed</dt><dd>{decision.applicant}</dd>
   <dt>FDA receipt date</dt><dd><time dateTime={decision.date_received}>{decision.date_received}</time></dd>
   <dt>FDA decision date</dt><dd><time dateTime={decision.decision_date}>{decision.decision_date}</time></dd>
   <dt>Decision and pathway</dt><dd>Substantially Equivalent ({decision.decision_code}) · {decision.clearance_type} 510(k)</dd>
  </dl>
  <p><a href={witness.originalDecision.url} target="_blank" rel="noreferrer">Open the FDA decision record</a> · <a href={witness.acceptedAgencyReview.url+'#page=1'} target="_blank" rel="noreferrer">Open the FDA review, page 1</a></p>
  <p>The review references the <a href={href({...route,q:witness.acceptedAgencyReview.relatedAnalyzerApplication})}>separate {witness.acceptedAgencyReview.relatedAnalyzer} decision ({witness.acceptedAgencyReview.relatedAnalyzerApplication})</a>. They are not the same decision or catalogue record.</p>
  <details><summary>Why the indexed summary is not included</summary>
   <p>On both checked captures, the FDA’s indexed summary PDF for K263879 printed another application number (K261010) on page 1. The verified review and decision record above are separate from that file.</p>
  </details>
  <p>The record documents a dated FDA decision. It does not identify a current catalogue reference, shipment, installation, or market availability.</p>
 </section>;
}
