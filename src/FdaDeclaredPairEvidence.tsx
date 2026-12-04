import {Fragment} from 'react';
import {facilityArchive,selectFacilityEvidence,type FacilityEvidenceRecord} from './fda-facility-evidence';
import {additionalFdaDeclaredPairsFor,fdaDeclaredPairFor} from './fda-declared-pair';
import {routeHref,type Route} from './model';
import './fda-declared-pair.css';

type DeclaredPairEvidence=NonNullable<ReturnType<typeof fdaDeclaredPairFor>>;

function ArchivedObservation({evidence,route,hrefFor}:{evidence:DeclaredPairEvidence;route:Route;hrefFor:(target:Route)=>string}){
  const {pair,other,registration}=evidence;
  const otherId='fda-facility-'+other.fei;
  const inSearch=selectFacilityEvidence(route).some(entry=>entry.id===otherId);
  const otherRoute={...route,record:otherId,q:inSearch?route.q:''};
  const parties=[
    {role:'Manufacturer identified by importer',entry:pair.manufacturer},
    {role:'Importer identified by manufacturer',entry:pair.importer}
  ];
  return <>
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
      <p><a href={hrefFor(otherRoute)}>Open companion FDA facility record for FEI {other.fei}</a>{!inSearch&&<span> (outside your current search; clears search only)</span>}</p>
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
  </>;
}

export function FdaDeclaredPairEvidence({record,route,hrefFor=routeHref}:{record:FacilityEvidenceRecord;route:Route;hrefFor?:(target:Route)=>string}){
  const earlier=fdaDeclaredPairFor(record,facilityArchive.sha256);
  const additional=additionalFdaDeclaredPairsFor(record,facilityArchive.sha256);
  if(!earlier&&!additional)return null;
  return <section className="fda-declared-pair" aria-labelledby="fda-declared-pair-title">
    <h4 id="fda-declared-pair-title">FDA-reported manufacturer and importer</h4>
    {earlier&&<ArchivedObservation evidence={earlier} route={route} hrefFor={hrefFor}/>}
    {additional&&<details>
      <summary>Read additional FDA registration reporting</summary>
      <p>Weekly FDA registration and listing files packaged on <time dateTime={additional.packagingDate}>{additional.packagingDate}</time> and checked on <time dateTime={additional.reviewedOn}>{additional.reviewedOn}</time> UTC. The packaging date is not a role effective date.</p>
      <p>Counts cover only the exact pairs below. They do not include the separate Gennevilliers observation. The same FDA file key may appear in both reports, so do not add the two report row counts. “Only” compares the two weekly files for this pair. A zero in an “only” row does not mean no reports were filed.</p>
      {additional.visible.map(({manufacturer,counts})=>{
        const other=additional.isImporter?manufacturer:additional.importer;
        const otherId='fda-facility-'+other.fei;
        const inSearch=selectFacilityEvidence(route).some(entry=>entry.id===otherId);
        return <div key={manufacturer.fei}>
          <h5>{manufacturer.name} · FEI {manufacturer.fei}</h5>
          <p>Reported importer: {additional.importer.name} · FEI {additional.importer.fei}.</p>
          <dl>
            <dt>Manufacturer report rows</dt><dd>{counts.manufacturerReportRows}</dd>
            <dt>Importer report rows</dt><dd>{counts.importerReportRows}</dd>
            <dt>Distinct FDA file keys for this pair</dt><dd>{counts.distinctPairFileIds}</dd>
            <dt>File keys reported in both directions</dt><dd>{counts.bothReportingDirections}</dd>
            <dt>File keys in the manufacturer report only</dt><dd>{counts.manufacturerReportOnly}</dd>
            <dt>File keys in the importer report only</dt><dd>{counts.importerReportOnly}</dd>
            <dt>File keys with an exact manufacturer listing match</dt><dd>{counts.exactManufacturerListingCompanions} of {counts.distinctPairFileIds}</dd>
          </dl>
          <p><a href={hrefFor({...route,record:otherId,q:inSearch?route.q:''})}>Open companion FDA facility record for FEI {other.fei}</a>{!inSearch&&<span> (outside your current search; clears search only)</span>}</p>
        </div>;
      })}
      {additional.scopeCheck&&<>
        <p>A separate check searched {additional.scopeCheck.checkedRegistrationKeys} verified registration keys in both reporting roles. It reproduced {additional.scopeCheck.alreadyReviewedPairs} previously reviewed pairs. For the other {additional.scopeCheck.noLiteralMatchPairs} combinations, neither of these two weekly FDA files contained an exact match. This does not rule out a relationship or import activity.</p>
        {additional.isImporter&&<p>The importer-side file also had {additional.scopeCheck.heldImporterReportRows} reports for this importer key and {additional.scopeCheck.unresolvedManufacturerKeys} unresolved manufacturer key. Of these, {additional.scopeCheck.heldFileKeysAlsoInReviewedPairs} used a file ID also seen in a reviewed pair. A file ID alone cannot identify the manufacturer, so these reports stay outside the counts above.</p>}
        <p><a href={additional.scopeCheck.methodUrl} target="_blank" rel="noreferrer">Weekly reporting scope and limitations (new tab)</a></p>
      </>}
      <p>One-sided reporting or a missing listing match does not disprove a relationship. These records do not establish product identity, current roles, ownership, trading partners, customs importer-of-record status or shipments.</p>
      <p><a href={additional.receiptUrl} target="_blank" rel="noreferrer">FDA source receipts and scope (new tab)</a></p>
    </details>}
  </section>;
}
