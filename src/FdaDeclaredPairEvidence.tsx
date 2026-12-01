import {Fragment} from 'react';
import {facilityArchive,selectFacilityEvidence,type FacilityEvidenceRecord} from './fda-facility-evidence';
import {fdaDeclaredPairFor} from './fda-declared-pair';
import {routeHref,type Route} from './model';
import './fda-declared-pair.css';

export function FdaDeclaredPairEvidence({record,route}:{record:FacilityEvidenceRecord;route:Route}){
  const evidence=fdaDeclaredPairFor(record,facilityArchive.sha256);
  if(!evidence)return null;
  const {pair,other,registration}=evidence;
  const otherId='fda-facility-'+other.fei;
  const inSearch=selectFacilityEvidence(route).some(entry=>entry.id===otherId);
  const otherRoute={...route,record:otherId,q:inSearch?route.q:''};
  const parties=[
    {role:'Manufacturer identified by importer',entry:pair.manufacturer},
    {role:'Importer identified by manufacturer',entry:pair.importer}
  ];
  return <section className="fda-declared-pair" aria-labelledby="fda-declared-pair-title">
    <h4 id="fda-declared-pair-title">FDA-reported manufacturer and importer</h4>
    <p>In one archived FDA observation, two published reports name the same establishments for the same FDA file key. This is U.S. FDA evidence, even when a filed address is outside the United States.</p>
    <details>
      <summary>Read the archived FDA role observation</summary>
      <dl>
        {parties.map(({role,entry})=><Fragment key={entry.fei}>
          <dt>{role}</dt><dd>
            <strong>{entry.name}</strong> · FEI {entry.fei}<br/>
            Registration number {entry.registrationNumber}; FDA registration key {entry.registrationKey}; filed country {entry.filedCountry}<br/>
            {registration.member}, logical record {entry.record} (header included)
          </dd>
        </Fragment>)}
        <dt>FDA FILE ID</dt><dd>{pair.fileId} (internal FDA file key, not a product REF, UDI, or customs identifier)</dd>
        <dt>FDA archive packaging date</dt><dd><time dateTime={pair.packagingDate}>{pair.packagingDate}</time> (ZIP member metadata; no time zone)</dd>
        <dt>Retrieved and checked</dt><dd><time dateTime={pair.retrievedOn}>{pair.retrievedOn}</time> UTC</dd>
        <dt>Role effective dates</dt><dd>Not reported</dd>
      </dl>
      <p>These reports do not establish present registration or role status, a commercial agreement, legal ownership or outside-group affiliation, product identity, customs importer-of-record status, or any shipment.</p>
      <h5>Exact FDA source rows</h5>
      <ul>
        {pair.reports.map(report=>{
          const source=pair.sources.find(s=>s.kind===report.kind);
          return <li key={report.kind}><strong>{report.title}</strong><br/>
            {source?.member}, logical record {report.record} (header included){report.rowId?'; source row ID '+report.rowId:''}
          </li>;
        })}
      </ul>
      <p><a href={routeHref(otherRoute)}>Open companion FDA facility record for FEI {other.fei}</a>{!inSearch&&<span> (outside your current search; clears search only)</span>}</p>
      <details>
        <summary>Show FDA archive fingerprints and original links</summary>
        <p>Publisher: {pair.publisher}</p>
        <ul>{pair.sources.map(source=><li key={source.kind}>
          <a href={source.url} target="_blank" rel="noreferrer">FDA {source.member} ZIP (new tab)</a><br/>
          <small>SHA-256: <code>{source.sha256}</code></small>
        </li>)}</ul>
        <a href={pair.layoutUrl} target="_blank" rel="noreferrer">FDA weekly file layout (new tab)</a>
      </details>
    </details>
  </section>;
}
