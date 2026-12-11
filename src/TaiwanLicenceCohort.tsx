import {useLayoutEffect,useRef,useState} from 'react';
import {routeHref,type Route} from './model';
import {publishedTaiwanUdiPairs,selectTaiwanLicenceCohort,taiwanFiledSupplyLabel,taiwanLicenceReceipt,taiwanStaREvolutionPermit} from './taiwan-licence-cohort';
import {twAdditionalImportNotices} from './tw-additional-import-notices';
import {allOlderDrrvTaiwanModelsMatch,olderDrrvTaiwanLicence} from './drvv-taiwan-model-match';
import {twVwfAgStock} from './tw-vwf-ag-customer-stock';
import {isTaiwanSupplementSearch,NewerCatalogueLicenceFromTaiwan,TaiwanRegistrySupplement,UsRegistryLinkFromTaiwan} from './TaiwanRecallRegistryLinks';

const size=10;
const dated=(s:string)=>s?<time dateTime={s.replaceAll('/','-')}>{s}</time>:'Not filled in';
const original=(href:string,title:string)=><a href={href} target="_blank" rel="noreferrer">{title} (new tab)</a>;

export function TaiwanLicenceCohort({route}:{route:Route}){
 const [limit,setLimit]=useState(size);
 const nextSummary=useRef<HTMLElement>(null);
 const focusStart=useRef<number|null>(null);
 useLayoutEffect(()=>{
  if(focusStart.current!==null){nextSummary.current?.focus();focusStart.current=null;}
 },[limit]);
 const {capturedOn,summary}=taiwanLicenceReceipt;
 const records=selectTaiwanLicenceCohort(route.q);
 return <section aria-labelledby="tw-licence-cohort-title">
  <h3 id="tw-licence-cohort-title" tabIndex={-1}>Taiwan FDA: Stago licence and device snapshot</h3>
  <p>On <time dateTime={capturedOn}>{capturedOn}</time>, two exact Diagnostica Stago manufacturer names matched <strong>{summary.licenceKeys} licences</strong> across {summary.registerRows} register rows. The six licences in the older instrument archive are already included, not six more.</p>
  <p>The source audit matched {summary.udiPairs} licence–device identifier pairs. This reader shows <strong>{publishedTaiwanUdiPairs} reviewed pairs</strong> across {summary.linkedLicenceKeys} licences; two related supply references stay in the source audit. No exact link in this snapshot for the other {summary.unlinkedLicenceKeys} licences does not mean they have no device identifier.</p>
  <p>The register shows cancellation for {summary.cancelled} licences. Of the {summary.cancellationBlank} with no cancellation value, {summary.blankAndDateNotPast} print an expiry on or after the snapshot date and {summary.cancellationBlank-summary.blankAndDateNotPast} print an earlier expiry. These are recorded fields, not a determination of current authorization. These records do not prove stock, imports, or actual manufacturing locations.</p>
  <p>Search by printed licence ID with its full prefix, product name, exact model or device identifier. This is a dated sample of the two named manufacturers, not a full group portfolio.</p>
  {records.length>0?<p role="status">Showing {Math.min(limit,records.length)} of {records.length} {route.q?'matching':'reviewed'} {records.length===1?'licence':'licences'}.</p>:!isTaiwanSupplementSearch(route.q)&&<p role="status">No selected licence matches this search. This does not establish absence from the register.</p>}
  {records.slice(0,limit).map((record,i)=><details className="catalogue-reader" key={record.licence} open={records.length===1||undefined}>
   <summary ref={i===focusStart.current?nextSummary:undefined}>{record.rows[0].product} · {record.licence}</summary>
   <p><a href={routeHref({...route,q:record.licence,twRegister:'snapshot'})}>Link to this licence</a></p>
   <p>One licence with {record.rows.length} filed {record.rows.length===1?'row':'rows'}; multiple rows do not mean multiple licences or sites.</p>
   <dl>
   {record.rows.map(row=><div key={row.ordinal}>
    <dt>Licence data row {row.ordinal}</dt>
    <dd>
      <p>{row.product} · {row.manufacturer}</p>
      <p>Licence applicant: {row.applicant} · business ID {row.applicantBusinessId||'not filled in'}. This is not the customs importer of record.</p>
      <p>Issue: {dated(row.issuedAsPrinted)} · Expiry as printed: {dated(row.expiryAsPrinted)} · Cancellation field: {row.cancellation||'blank'}{row.cancellationDate&&<> · Cancellation date: {dated(row.cancellationDate)}</>}.</p>
      <p>Manufacturer address as listed: {row.manufacturerAddressAsPrinted||'not filled in'} · QSD: {row.qsd||'blank'}.</p>
    </dd>
   </div>)}
   </dl>
   <h4>{record.licence===taiwanStaREvolutionPermit?'Supply identifiers filed under this analyzer licence':'Device identifiers matched to this licence'}</h4>
   {record.licence===taiwanStaREvolutionPermit&&<p>The UDI register repeats the STA-R Evolution analyzer name on these entries. The licence specification and manufacturer catalogue identify the six displayed entries as supplies, not analyzers. Names and references do not establish current authorization or imports.</p>}
   {record.devices.length?<ul>
    {record.devices.map(device=><li key={device.basicDi}>{taiwanFiledSupplyLabel(device)||device.chineseProduct} · Model {device.model||'not filled in'} · Basic DI {device.basicDi} · Taiwan UDI data row {device.ordinal}<UsRegistryLinkFromTaiwan basicDi={device.basicDi} licence={device.licence}/><NewerCatalogueLicenceFromTaiwan basicDi={device.basicDi} licence={device.licence}/></li>)}
   </ul>:<p>No exact licence-number match in this UDI snapshot.</p>}
   {record.licence===olderDrrvTaiwanLicence&&allOlderDrrvTaiwanModelsMatch&&<p>These three models match the primary identifiers in the older U.S. NLM records. <a href={routeHref({...route,jurisdiction:'US',q:'K061805',twRegister:undefined})} data-finding-opener="drvv:taiwan-to-older" data-finding-destination="drvv-older-to-newer-listing-title">Compare those U.S. device records under K061805</a>. The match does not establish an import, current authorization, or a K263879 device identity.</p>}
   {record.licence===taiwanStaREvolutionPermit&&<p>Source locator: Taiwan FDA licence rows 32000 and 32002; Taiwan UDI rows above; {original('https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf#page=7','Stago 2024 catalogue, supplies tables, pages 7 and 61')}.</p>}
   {twVwfAgStock.licence===record.licence&&<p><a href={routeHref({...route,page:'regulation',q:twVwfAgStock.q,twRegister:undefined})}>Open the separately dated customer-stock notice for REF 00518</a>.</p>}
   {twAdditionalImportNotices.filter(n=>n.permit===record.licence).map(n=><p key={n.id}><a href={routeHref({...route,page:'trade',q:'Taiwan notice '+n.id})}>Open affected-import evidence only for REF {n.ref}</a>.</p>)}
   {record.licence==='衛部醫器輸字第029598號'&&<p><a href={routeHref({...route,page:'trade',q:'00662'})}>Open separate affected-import notices for REF 00662</a>.</p>}
  </details>)}
  {limit<records.length&&<button type="button" onClick={()=>{focusStart.current=limit;setLimit(x=>x+size);}}>Show 10 more licences</button>}
  <TaiwanRegistrySupplement route={route}/>
  <details>
   <summary>Audit snapshot sources and archived rows</summary>
   <p>Taiwan Food and Drug Administration. Row numbers count data records after the header, not physical lines.</p>
   <ul><li>{original('https://data.gov.tw/dataset/9576','Open licence register dataset 9576')} · 68_2.csv</li>
   <li>{original('https://data.gov.tw/dataset/151955','Open Taiwan UDI dataset 151955')} · 197_2.csv</li></ul>
   <p>Reused under the {original('https://data.gov.tw/license','Government Open Data License v1.0')}.</p>
  </details>
 </section>;
}
