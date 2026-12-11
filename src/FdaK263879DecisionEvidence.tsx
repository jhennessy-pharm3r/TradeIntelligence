import type {Route} from './model';
import witness from '../lanes/d-i-fda-k263879-20261210/receipt.json';
import listingEvidence from '../lanes/d-i-fda-drvv-listing-reader/runtime.json';
import {allOlderDrrvTaiwanModelsMatch,olderDrrvTaiwanLicence,olderDrrvTaiwanSnapshotDate} from './drvv-taiwan-model-match';

const decision=witness.acceptedDecision;
const normalize=(s:string)=>s.trim().toLowerCase().replace(/®/g,'').replace(/\s+/g,' ');
const terms=new Set([normalize(decision.k_number),normalize(decision.device_name)]);
function EarlierDrrvModels({route,href}:{route:Route;href:(target:Route)=>string}){
 return <>
  <p>The three NLM records below refer to K061805. Their NLM catalogue-number fields are blank. The model strings agree with the references in the <a href={listingEvidence.olderCatalogue.url+'#page=36'} target="_blank" rel="noreferrer">2025 Stago North American catalogue, printed page 35</a>.</p>
  <ul>{listingEvidence.olderReferencedModels.map(x=><li key={x.primaryDi}><strong>{x.brandAsFiled}</strong> · dated catalogue REF {x.catalogueREFAsPublished}<br/>
   <a href={'https://accessgudid.nlm.nih.gov/devices/'+x.primaryDi} target="_blank" rel="noreferrer">NLM primary DI {x.primaryDi}</a> · unit-of-use DI {x.unitOfUseDi}<br/>
   <small>NLM public version date <time dateTime={x.registryPublicVersionDate}>{x.registryPublicVersionDate}</time></small></li>)}</ul>
  {allOlderDrrvTaiwanModelsMatch&&<p>The Taiwan FDA snapshot dated <time dateTime={olderDrrvTaiwanSnapshotDate}>{olderDrrvTaiwanSnapshotDate}</time> reports the same three device identifiers and models under one licence. <a href={href({...route,jurisdiction:'TW',q:olderDrrvTaiwanLicence,twRegister:'snapshot'})} data-finding-opener={route.q==='K061805'?'drvv:older-to-taiwan':'drvv:newer-context-to-taiwan'} data-finding-destination="tw-licence-cohort-title">Open the corresponding Taiwan licence record</a>. The match does not link those devices to K263879 or any shipment.</p>}
 </>;
}

export function FdaK263879DecisionEvidence({route,href}:{route:Route;href:(target:Route)=>string}){
 if(route.page!=='products'||route.record||(route.jurisdiction&&route.jurisdiction!=='US'))return null;
 const query=normalize(route.q);
 if(query==='k061805')return <section className="ledger" aria-labelledby="drvv-older-to-newer-listing-title">
  <p className="kicker">U.S. FDA LISTING · RELATED SOURCE RECORD</p>
  <h2 id="drvv-older-to-newer-listing-title" tabIndex={-1}>Related newer FDA listing</h2>
  <p>A separate newer FDA listing names Screen and Confirm under K263879 but gives no exact package variant or device identifier.</p>
  <EarlierDrrvModels route={route} href={href}/>
  <p><a href={href({...route,q:'K263879'})} data-finding-opener="drvv:older-to-newer" data-finding-destination="fda-k263879-exact-title">Compare the newer FDA decision K263879 and its listing</a></p>
 </section>;
 if(!terms.has(query))return null;
 return <section className="ledger" aria-labelledby="fda-k263879-exact-title">
  <p className="kicker">U.S. FDA DECISION · SUPPORTING EVIDENCE</p>
  <h2 id="fda-k263879-exact-title" tabIndex={-1}>FDA decision K263879</h2>
  <dl>
   <dt>Device name as filed</dt><dd>{decision.device_name}</dd>
   <dt>Applicant as filed</dt><dd>{decision.applicant}</dd>
   <dt>FDA receipt date</dt><dd><time dateTime={decision.date_received}>{decision.date_received}</time></dd>
   <dt>FDA decision date</dt><dd><time dateTime={decision.decision_date}>{decision.decision_date}</time></dd>
   <dt>Decision and pathway</dt><dd>Substantially Equivalent ({decision.decision_code}) · {decision.clearance_type} 510(k)</dd>
  </dl>
  <p><a href={witness.originalDecision.url} target="_blank" rel="noreferrer">Open the FDA decision record</a> · <a href={witness.acceptedAgencyReview.url+'#page=1'} target="_blank" rel="noreferrer">Open the FDA review, page 1</a></p>
  <p>The review references the <a href={href({...route,q:witness.acceptedAgencyReview.relatedAnalyzerApplication})}>separate {witness.acceptedAgencyReview.relatedAnalyzer} decision ({witness.acceptedAgencyReview.relatedAnalyzerApplication})</a>. They are not the same decision or catalogue record.</p>
  <section className="catalogue-reader" aria-labelledby="fda-k263879-listing-title">
   <h3 id="fda-k263879-listing-title">The FDA listing names two products</h3>
   <p>Both names appear on one listing for this decision, in the FDA weekly files packaged December 7, 2026.</p>
   <ul>{listingEvidence.newListing.proprietaryNames.map(r=><li key={r.name}>{r.name}</li>)}</ul>
   <dl><dt>FDA listing ID</dt><dd>{listingEvidence.newListing.registrationListingId}</dd>
   <dt>FDA establishment ID (FEI)</dt><dd>{listingEvidence.newListing.establishmentFei}</dd>
   <dt>Product code as filed</dt><dd>{listingEvidence.newListing.productCodeAsFiled}</dd>
   <dt>Role on this listing</dt><dd>{listingEvidence.newListing.roleName} (type {listingEvidence.newListing.roleCodeAsFiled})</dd></dl>
   <p>The FDA role identifies the establishment for complaint files. It does not show that this site made or imported the products. The listing does not say which Screen package variant or device identifier is covered.</p>
   <details><summary>Original FDA listing sources</summary>
    <p>Listing record {listingEvidence.newListing.registrationListingLogicalRecord}, counting the header. Each product name has its own row in the proprietary-name file.</p>
    <ul>{listingEvidence.newListing.sources.map(x=><li key={x.member}><a href={x.url} target="_blank" rel="noreferrer">{x.member}</a> · <small>Original SHA-256 <code style={{overflowWrap:'anywhere'}}>{x.sha256}</code></small></li>)}</ul>
   </details>
  </section>
  <details data-restore-finding-disclosure><summary>Compare the earlier device IDs and catalogue models</summary>
   <p>The records refer to <a href={href({...route,q:'K061805'})} data-finding-opener="drvv:newer-to-older" data-finding-destination="drvv-older-to-newer-listing-title">the earlier FDA decision K061805</a>, not K263879.</p>
   <EarlierDrrvModels route={route} href={href}/>
   <p>Do not attach these older device identifiers to the new listing without a source that names the exact device and decision together.</p>
  </details>
  <details><summary>Why the indexed summary is not included</summary>
   <p>On both checked captures, the FDA’s indexed summary PDF for K263879 printed another application number (K261010) on page 1. The verified review and decision record above are separate from that file.</p>
  </details>
  <p>The decision and weekly listing do not establish current availability, installation, payment, or any import or shipment.</p>
 </section>;
}
