import data from '../lanes/j-i-tw-recall-udi-reader/runtime.json';
import ref039044 from '../lanes/d-i-tw-039044-ref-reader/runtime.json';
import {routeHref,type Route} from './model';

const key=(s:string)=>s.trim().toLowerCase().replace(/\s+/g,' ');
const newLicence=data.latest.newLicenceKey;
const first=data.latest.newSourceRows[0];
const knownNewKeys=new Set([newLicence,first.reviewDocumentId,first.product,ref039044.reference].map(key));
export const isTaiwanSupplementSearch=(q:string)=>knownNewKeys.has(key(q));
export function TaiwanRegistryLinkFromUs({primary}:{primary:string}){
 const exact=data.relatedDi.find(x=>x.basicDi===primary);
 if(!exact)return null;
 const href=routeHref({page:'products',q:exact.basicDi,jurisdiction:'TW',record:'',twRegister:'snapshot'});
 return <p><a href={href}>Open the matching Taiwan UDI record</a> · Licence {exact.licence}. The same identifier does not establish that a recalled lot reached Taiwan.</p>;
}
export function NewerCatalogueLicenceFromTaiwan({basicDi,licence}:{basicDi:string;licence:string}){
 if(basicDi!==ref039044.olderBasicDi||licence!==ref039044.olderLicence)return null;
 const newerHref=routeHref({page:'products',q:ref039044.newLicence,jurisdiction:'TW',record:'',twRegister:'snapshot'});
 return <span> · <a href={newerHref}>Compare the newer licence that prints REF {ref039044.reference}</a>. This identifier is filed under the older licence in the reviewed snapshot.</span>;
}
export function UsRegistryLinkFromTaiwan({basicDi,licence}:{basicDi:string;licence:string}){
 const exact=data.relatedDi.find(x=>x.basicDi===basicDi&&x.licence===licence);
 if(!exact)return null;
 const recallHref=routeHref({page:'regulation',q:exact.usRecall,jurisdiction:'US',record:''});
 return <span> · <a href={exact.nlm} target="_blank" rel="noreferrer">Matching U.S. registry identifier</a> · <a href={recallHref}>Open the historical U.S. recall reference</a>. This matches the printed identifier, not the licence or a shipment.</span>;
}
const dated=(s:string)=><time dateTime={s.replaceAll('/','-')}>{s}</time>;

export function TaiwanRegistrySupplement({route}:{route:Route}){
 if(route.page!=='products'||route.jurisdiction!=='TW'||route.twRegister!=='snapshot'||route.record||
  (route.q.trim()&&!isTaiwanSupplementSearch(route.q)))return null;
 const c=data.latest.counts;
 return <section className="catalogue-reader" aria-labelledby="tw-registry-supplement-title">
  <h4 id="tw-registry-supplement-title" tabIndex={-1}>Taiwan FDA: December 10 licence update</h4>
  <p>The <time dateTime={data.downloadDate}>{data.downloadDate}</time> register has {c.currentLicenceKeys} licence keys across {c.currentSourceRows} rows for the same two manufacturer names. One key is new since the December 8 snapshot above. The UDI export has not changed.</p>
  <details open={isTaiwanSupplementSearch(route.q)||undefined}>
   <summary>{first.product} · {newLicence}</summary>
   <p><a href={routeHref({...route,q:newLicence})}>Link to this exact licence</a></p>
   <p>The register has one licence with two filed rows. The applicant is {first.applicant}; the named manufacturer is {first.manufacturer}. These fields do not identify the customs importer or the manufacturing site for any lot.</p>
   <dl>
    <dt>Issue date as printed</dt><dd>{dated(first.issuedAsPrinted)}</dd>
    <dt>Expiry as printed</dt><dd>{dated(first.expiryAsPrinted)}</dd>
    <dt>Change date as printed</dt><dd>{dated(first.changedAsPrinted)}</dd>
    <dt>Cancellation field</dt><dd>{first.cancellation||'Blank'}</dd>
    <dt>Review document ID as printed</dt><dd>{first.reviewDocumentId}</dd>
    <dt>Catalogue reference as printed</dt><dd>REF {ref039044.reference}, in the specification field of both Taiwan rows</dd>
   </dl>
   <p>Licence records: {data.latest.newSourceRows.map(x=>x.logicalRecord).join(' and ')}. One row repeats the same QSD identifier. That is not a count of permits or manufacturing sites.</p>
   <p>No exact match for this licence in the older UDI snapshot. That does not establish that the device has no identifier, or that it is or is not authorized or available today.</p>
   <p>The <a href={ref039044.catalogueUrl+'#page='+ref039044.pdfPage} target="_blank" rel="noreferrer">Stago catalogue (printed page {ref039044.printedPage})</a> confirms REF {ref039044.reference}. The <a href={routeHref({...route,q:ref039044.olderBasicDi})}>older Taiwan UDI record for REF {ref039044.reference}</a> and the <a href={ref039044.nlmUrl} target="_blank" rel="noreferrer">U.S. device registry</a> share an exact identifier. The Taiwan UDI row {ref039044.olderUdiRow} is filed under {ref039044.olderLicence}, not this newer licence.</p>
   <p>Source: Taiwan FDA, <a href="https://data.gov.tw/dataset/9576" target="_blank" rel="noreferrer">licence register</a> and <a href="https://data.gov.tw/dataset/151955" target="_blank" rel="noreferrer">Taiwan UDI register</a>, reused under the <a href="https://data.gov.tw/license" target="_blank" rel="noreferrer">Government Open Data License v1.0</a>.</p>
  </details>
 </section>;
}
