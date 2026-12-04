import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {trackAtlasFrenchSource} from './atlas/atlas-location';
import {frenchFeiPointId} from './atlas/fr-ban-address-atlas';
import {FdaListingEvidence} from './FdaListingEvidence';
import {selectFdaListingEvidence} from './fda-listing-evidence';
import {readDirectoryFilingTarget} from './stago-listing-directory-bridge';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {FdaRecallEvidence} from './FdaRecallEvidence';
import {StagoFdaEventCoverage} from './StagoFdaEventCoverage';
import {HistoricalFeiContext} from './HistoricalFeiContext';
import {FdaDeclaredPairEvidence} from './FdaDeclaredPairEvidence';
import {MappedBusinessAddressEvidence} from './MappedBusinessAddressEvidence';
import {selectMappedBusinessAddress} from './mapped-business-address';
import {FacilityCountryCoverage} from './FacilityCountryCoverage';
import {facilityRecordsByFiledCountry,type FiledCountrySelection} from './facility-country-coverage';
import {routeHref,type Route} from './model';
import {facilityCompanionHref} from './facilities-workspace';
import {registryDossierForExactQuery} from './organization-registry-dossiers';
import {facilityArchive,selectFacilityEvidence,type FacilityEvidenceRecord} from './fda-facility-evidence';

declare const __RELEASE_CONTENT_SHA256__: string;

export function FdaFacilityEvidence({route,record,closeHref,hrefFor=routeHref,standalone=false}:{route:Route;record?:FacilityEvidenceRecord;closeHref?:string;hrefFor?:(target:Route)=>string;standalone?:boolean}){
  const detailRef=useRef<HTMLElement>(null);
  const hash=useAnalyticalHash();
  const exactFrenchPoint=record?.kind==='facility'&&record.id===frenchFeiPointId;
  useLayoutEffect(()=>exactFrenchPoint?trackAtlasFrenchSource(frenchFeiPointId):undefined,[exactFrenchPoint]);
  useEffect(()=>{
    const detail=detailRef.current;
    // Native Back can restore a nested opener in the shared layout effect.
    // The article is the entry fallback, not a replacement for that focus.
    if(record&&detail&&!detail.contains(document.activeElement))detail.focus();
  },[record]);
  const matches=selectFacilityEvidence(route);
  const listing=record?selectFdaListingEvidence(record,facilityArchive.sha256):undefined;
  const filingTarget=record&&listing?readDirectoryFilingTarget(hash,route,record,listing):undefined;
  const mappedAddress=record?selectMappedBusinessAddress(route,record,facilityArchive.sha256,__RELEASE_CONTENT_SHA256__):undefined;
  const scope=JSON.stringify([route.q,route.jurisdiction]);
  const [countryView,setCountryView]=useState<{scope:string;selection:FiledCountrySelection}>();
  const [outlinesOpen,setOutlinesOpen]=useState(false);
  const selection=countryView?.scope===scope?countryView.selection:'all';
  const byCountry=facilityRecordsByFiledCountry(matches,selection);
  // The typed India dossier is a separate legal-unit source, not an FDA
  // facility search. Leave ordinary input, filters and actual FDA results alone.
  if(!standalone&&!record&&!route.record&&route.page==='organization'&&!route.jurisdiction&&!matches.length){
    const dossier=registryDossierForExactQuery(route.q);
    if(dossier?.kind==='india'&&dossier.id===route.q.trim().toLowerCase())return null;
  }
  return <section className="ledger" aria-labelledby="fda-facility-title">
    <p className="kicker">PUBLIC SOURCE READER · UNITED STATES FDA</p>
    <h2 id="fda-facility-title">FDA facility address records</h2>
    <p>{facilityArchive.admittedFeis} of {facilityArchive.checkedFeis} candidate FDA establishment IDs (FEIs) have exact facility address records in this weekly file. {facilityArchive.unresolvedFeis} remain unresolved in this snapshot. This is not a count of company sites.</p>
    {record&&<p>The evidence jurisdiction is the United States. A record’s address may be in another country.</p>}
    {!record&&<StagoFdaEventCoverage route={route}/>}
    {!record&&<FacilityCountryCoverage records={matches} selection={selection} choose={selection=>setCountryView({scope,selection})}
      outlinesOpen={outlinesOpen} setOutlinesOpen={setOutlinesOpen}/>}
    {record?<article key={record.id} ref={detailRef} tabIndex={-1} className="detail" aria-labelledby="fda-facility-record-title">
      <a className="close" href={closeHref??hrefFor({...route,record:''})}>Close facility detail</a>
      <p className="kicker">FDA ESTABLISHMENT ID · {record.fei}</p>
      <h3 id="fda-facility-record-title">{record.kind==='facility'?record.name:'Unresolved in this snapshot'}</h3>
      {record.kind==='facility'?<>
        <dl>
          <dt>FEI</dt><dd>{record.fei}</dd>
          <dt>Registration number</dt><dd>{record.registration}</dd>
          <dt>Facility address as filed</dt><dd>
            <div>{record.address.line1}</div>
            {record.address.line2&&<div>{record.address.line2}</div>}
            <div>{[record.address.locality,record.address.state,record.address.zip].filter(Boolean).join(', ')}</div>
            {record.address.postal&&<div>{record.address.postal==='--'?'Postal code not provided (FDA filed --)':record.address.postal}</div>}
          </dd>
          <dt>Facility country as filed</dt><dd>{record.address.country}</dd>
          <dt>Expiry year as filed</dt><dd>{record.expiryYear}</dd>
          <dt>Source location</dt><dd>{record.locator}</dd>
        </dl>
        <p>The as-filed expiry year is not a registration date or proof of current registration status. One returned device-listing record in openFDA (dataset date {record.corroborationDate}) corroborated the selected identity and address fields. This address cross-check did not verify product listings or roles.</p>
        {mappedAddress&&<MappedBusinessAddressEvidence view={mappedAddress}/>}
        {listing&&<FdaListingEvidence evidence={listing} target={filingTarget}/>}
        <FdaRecallEvidence record={record}/>
        <FdaDeclaredPairEvidence key={record.id} record={record} route={route}
          hrefFor={standalone?target=>facilityCompanionHref(target,hash):undefined}/>
      </>:<p>No exact facility address row was found in the weekly file, and the matching openFDA query returned no record. This does not show that the facility is unregistered, inactive, or nonexistent.</p>}
      <HistoricalFeiContext record={record}/>
      <p>The facility-address file by itself does not establish legal ownership, group affiliation, an activity or regulatory role, approval, or trade.</p>
      <dl>
        <dt>ZIP member date</dt><dd><time dateTime={facilityArchive.memberDate}>{facilityArchive.memberDate}</time> (packaging date, no time zone)</dd>
        <dt>Retrieved on</dt><dd><time dateTime={facilityArchive.retrievedOn}>{facilityArchive.retrievedOn}</time></dd>
      </dl>
      <details><summary>Show FDA source archive fingerprint</summary><dl>
        <dt>Member</dt><dd>{facilityArchive.member}</dd>
        <dt>SHA-256</dt><dd><code>{facilityArchive.sha256}</code></dd>
      </dl></details>
      <p><a href={facilityArchive.url} target="_blank" rel="noreferrer">Open FDA registration ZIP (new tab)</a></p>
    </article>:byCountry.length?<ul className="records" aria-label="FDA establishment IDs in view">
      {byCountry.map(r=><li key={r.id}><a data-finding-opener={'facility:'+r.id} href={hrefFor({...route,record:r.id})}><div>
        <small>{r.kind==='facility'?'FDA facility address as filed':'Unresolved in this snapshot'}</small>
        <strong>{r.kind==='facility'?r.name:'FEI '+r.fei}</strong>
      </div>{r.kind==='facility'&&<span>{r.fei} ↗</span>}</a></li>)}
    </ul>:<p className="empty">No FDA facility-address evidence matches these filters.</p>}
  </section>;
}
