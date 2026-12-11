import type {Route} from './model';
import {expertCorEvidence as receipt,selectExpertCorScope} from './expertcor-record-scope';

const evidenceTitle='expertcor-exact-model-title';
const northRef=receipt.northAmerica2025.catalogueReference;
const globalRef=receipt.global2024.catalogueReference;

export function ExpertCorModelEvidence({route,href}:{route:Route;href:(arg:Route)=>string}){
 const scope=selectExpertCorScope(route);
 if(!scope)return null;
 return <section className="ledger" aria-labelledby={evidenceTitle}>
  <p className="kicker">PRODUCT IDENTITY · SUPPORTING EVIDENCE</p>
  <h2 id={evidenceTitle} tabIndex={-1}>ExpertCor Routine: separate catalogue references</h2>
  <p>The catalogues print the same product name under different references. They are kept separate here. These records do not establish where the product was manufactured, imported or sold, or whether it is currently authorized.</p>
  <div className="catalogue-reader">
   {scope.us&&<article aria-labelledby="expertcor-north-america-title">
    <h3 id="expertcor-north-america-title">North American catalogue {northRef} · matching NLM model</h3>
    <dl>
     <dt>Reference in Stago’s 2025 catalogue</dt><dd>{northRef} · {receipt.northAmerica2025.useTextAsPrinted}</dd>
     <dt>Version or model in the NLM record</dt><dd>{receipt.nlmRecord.modelAsFiled}</dd>
     <dt>Catalogue number in the NLM record</dt><dd>Blank</dd>
     <dt>Labeler as filed</dt><dd>{receipt.nlmRecord.labelerAsFiled}</dd>
     <dt>NLM primary device identifier</dt><dd>{receipt.nlmRecord.deviceIdentifier}</dd>
     <dt>NLM public version date</dt><dd><time dateTime={receipt.nlmRecord.publicVersionDate}>{receipt.nlmRecord.publicVersionDate}</time></dd>
    </dl>
    <p>The catalogue and NLM record agree on the name and the printed reference/model. The catalogue does not fill the NLM catalogue field. A labeler is not necessarily the manufacturer or importer.</p>
    <p><a href={receipt.sourcePins.us.url+'#page='+receipt.northAmerica2025.pdfPage} target="_blank" rel="noreferrer">Open Stago’s North American catalogue, page 45</a> · <a href={'https://accessgudid.nlm.nih.gov/devices/'+receipt.nlmRecord.deviceIdentifier} target="_blank" rel="noreferrer">Open the original NLM record</a></p>
    {!scope.global&&<p><a href={href({...route,q:globalRef,jurisdiction:''})} data-finding-opener="expertcor:north-to-global" data-finding-destination={evidenceTitle}>Compare the separate global reference {globalRef}</a></p>}
   </article>}
   {scope.global&&<article aria-labelledby="expertcor-global-title">
    <h3 id="expertcor-global-title">Global catalogue {globalRef} · {receipt.global2024.useTextAsPrinted}</h3>
    <p>The 2024 global edition prints this reference for the same name. The North American device identifier is not assigned to this catalogue entry.</p>
    <p><a href={receipt.sourcePins.global.url+'#page='+receipt.global2024.pdfPage} target="_blank" rel="noreferrer">Open the global catalogue, PDF page 59</a></p>
    {!scope.us&&<p><a href={href({...route,q:northRef,jurisdiction:'US'})} data-finding-opener="expertcor:global-to-north" data-finding-destination={evidenceTitle}>Compare the separate North American reference {northRef}</a></p>}
   </article>}
  </div>
 </section>;
}
