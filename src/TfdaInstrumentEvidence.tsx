import {useState} from 'react';
import {TaiwanLicenceCohort} from './TaiwanLicenceCohort';
import {routeHref,type Route} from './model';
import {tfdaInstrumentEvidence,tfdaInstrumentMode} from './tfda-instrument-evidence';
import './tfda-instrument-evidence.css';

export function TfdaInstrumentEvidence({route}:{route:Route}){
  const [snapshotChoice,setSnapshotChoice]=useState<{query:string;show:boolean}>();
  const directSnapshot=/^taiwan snapshot(?: |$)/i.test(route.q.trim());
  const snapshot=directSnapshot&&snapshotChoice?.query!==route.q?true:(snapshotChoice?.show??false);
  const mode=tfdaInstrumentMode(route);
  if(mode==='none')return null;
  const view=tfdaInstrumentEvidence(route);
  const changing={...route,jurisdiction:mode==='entry'?'TW':'',record:''};
  return <section className="ledger tfda-instrument-evidence" aria-labelledby="tfda-instrument-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="tfda-instrument-title">Taiwan FDA instrument licence records</h2>
    {mode==='entry'?<p>Read six administrative equipment records from the Taiwan FDA. They are separate from published findings.</p>:
      <p>These are supporting records for the Taiwan FDA evidence jurisdiction. Search by printed name or the full licence ID, including the prefix. Numeric suffixes are not unique. These records are separate from published totals and downloads.</p>}
    <p><a href={routeHref(changing)}>{mode==='entry'?'View Taiwan FDA instrument records':'Return to all evidence jurisdictions'}</a></p>
    {view&&<p><button type="button" aria-pressed={snapshot} onClick={()=>setSnapshotChoice({query:route.q,show:!snapshot})}>{snapshot?'Return to six archived instrument licences':'Browse 60 licences in the newer Taiwan snapshot'}</button></p>}
    {view&&snapshot&&<TaiwanLicenceCohort key={route.q} route={route}/>}
    {view&&!snapshot&&<>
      <dl>
        <dt>Source</dt><dd>{view.publisher}, {view.datasetTitle} (dataset {view.datasetId})</dd>
        <dt>Archive packaged</dt><dd><time dateTime={view.archivePackagingDate}>{view.archivePackagingDate}</time> (ZIP member metadata; time zone not stated)</dd>
        <dt>Original retrieved</dt><dd><time dateTime={view.retrievedOn}>{view.retrievedOn}</time> UTC</dd>
      </dl>
      <p>The issue date is what the register prints. These records do not establish current authorization, market availability, an exact REF or UDI, an identity in another jurisdiction, a manufacturing site, or a commercial or shipment relationship.</p>
      <section aria-labelledby="tfda-instrument-rows">
        <h3 id="tfda-instrument-rows">Reviewed ordinary instrument records</h3>
        {view.rows.length?view.rows.map(row=><details className="catalogue-reader" key={row.licenceIdAsFiled}>
          <summary>{row.englishLabelAsFiled} · {row.licenceIdAsFiled}</summary>
          <dl>
            <dt>Licence ID as filed</dt><dd>{row.licenceIdAsFiled}</dd>
            <dt>Manufacturer as listed</dt><dd>{row.manufacturerAsFiled}</dd>
            <dt>Issue date as filed</dt><dd><time dateTime={row.issueDate}>{row.issueDateAsFiled}</time> (year/month/day)</dd>
            <dt>Original row locations</dt><dd>
              <ul>{row.locators.map(locator=><li key={locator.logicalRecordIncludingHeader}>
                {view.member}, logical record {locator.logicalRecordIncludingHeader} (header included); physical line {locator.physicalLineAtEnd} at record end.
              </li>)}</ul>
            </dd>
          </dl>
          <p>Both rows agree on the displayed fields. This is one licence ID, not two devices or a finding that the undisplayed fields are identical.</p>
        </details>):<p className="empty">No reviewed Taiwan FDA instrument records match this search. That is not evidence of absence from the source.</p>}
      </section>
      <p>{view.attribution} <a href={view.licenceUrl} target="_blank" rel="noreferrer">Read the reuse licence (new tab)</a>.</p>
      <details>
        <summary>Audit the Taiwan FDA source archive</summary>
        <p>SHA-256: <code>{view.archiveSha256}</code></p>
        <ul>
          <li><a href={view.sourceUrl} target="_blank" rel="noreferrer">Open Taiwan FDA original CSV ZIP (new tab)</a></li>
          <li><a href={view.datasetUrl} target="_blank" rel="noreferrer">Read official dataset and rights information (new tab)</a></li>
        </ul>
      </details>
    </>}
  </section>;
}
