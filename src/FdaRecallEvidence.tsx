import type {FacilityEvidenceRecord} from './fda-facility-evidence';
import {historicalRecallEvidenceForFacility,recallEvidenceForFacility} from './fda-recall-evidence';
import {enforcementReportsForRecall} from './fda-enforcement-evidence';
import {routeHref} from './model';
import {asserachromComparisonRoute,asserachromScope} from './asserachrom-recall-comparison';
import {antiXaComparisonRoute,antiXaSources} from './anti-xa-recall-comparison';

export function FdaRecallEvidence({record}:{record:FacilityEvidenceRecord}){
  const evidence=recallEvidenceForFacility(record);
  if(!evidence)return null;
  const history=historicalRecallEvidenceForFacility(record);
  const reports=enforcementReportsForRecall(evidence.records);
  return <section className="catalogue-reader" aria-labelledby="fda-recall-title">
    <h4 id="fda-recall-title">FDA device recall records for this FEI</h4>
    <p>FDA identifies <strong>{evidence.records[0].recallingFirm}</strong> as the recalling firm (FEI {evidence.cohort.fei}). The FEI matches this directory record, but does not identify an affected physical site or establish who manufactured a product.</p>
    <p>{evidence.records.length} product recall records under {evidence.groups.length} reported FDA event IDs for firm initiations in 2025. These counts describe this reviewed cohort only, not the firm’s full recall history.</p>
    <p>Firm initiation and FDA posting are different dates. These records do not establish current recall status, approval, an exact commercial REF or UDI, causality, or trade activity.</p>
    {evidence.groups.map(group=><details key={group.id} data-restore-finding-disclosure={group.id===asserachromScope.usEvent?true:undefined}>
      <summary>FDA event {group.id} · {group.records.length} product {group.records.length===1?'record':'records'}</summary>
      {group.id===antiXaSources.us.id&&<p><a href={routeHref(antiXaComparisonRoute())}>Compare this event with Health Canada RA-77769</a>. This does not add an FDA product record or event.</p>}
      {group.id===asserachromScope.usEvent&&<p><a href={routeHref(asserachromComparisonRoute())} data-finding-opener="asserachrom:fda" data-finding-destination="asserachrom-recall-sources">Compare this lot with Health Canada and the Danish source</a>. This does not add an FDA product record or event.</p>}
      <ul aria-label={'Product recall records for event '+group.id}>
        {group.records.map(r=>{
          const report=reports?.get(r.recallNumber);
          return <li key={r.cfresId}>
            <dl>
              <dt>FDA recall number</dt><dd>{r.recallNumber}</dd>
              <dt>Firm initiation</dt><dd><time dateTime={r.initiated}>{r.initiated}</time></dd>
              <dt>FDA posting</dt><dd><time dateTime={r.posted}>{r.posted}</time></dd>
              <dt>Source location</dt><dd>{r.locator} · CDRH {r.cfresId}</dd>
            </dl>
            <a href={r.officialUrl} target="_blank" rel="noreferrer">Open FDA record {r.cfresId} (new tab)</a>
            {report&&<details>
              <summary>FDA Enforcement Report for {r.recallNumber}</summary>
              <p>This is a companion for the same product recall number, not a new event. The report does not publish an FEI; the FEI above belongs to the separate CDRH recalling-firm record.</p>
              <dl>
                <dt>CDRH recall posting</dt><dd><time dateTime={report.cdrhPosted}>{report.cdrhPosted}</time></dd>
                <dt>FDA center classification date (as reported)</dt><dd><time dateTime={report.centerDate}>{report.centerDate}</time></dd>
                <dt>FDA Enforcement Report issued</dt><dd><time dateTime={report.issued}>{report.issued}</time></dd>
                <dt>Enforcement Report source</dt><dd>{report.locator} · API vintage <time dateTime={report.vintage}>{report.vintage}</time></dd>
                <dt>Enforcement Report SHA-256</dt><dd><code>{report.sha256}</code></dd>
              </dl>
              <a href={report.officialUrl} target="_blank" rel="noreferrer">Open exact FDA Enforcement Report query for {r.recallNumber} (live, new tab)</a>
            </details>}
          </li>;
        })}
      </ul>
    </details>)}
    {history&&<details>
      <summary>Historical FDA event {history.eventId} · {history.records.length} product recall records</summary>
      <p>This is one separate 2023 event. These product records are not part of the 2025 cohort above. The FDA named the same recalling firm and FEI.</p>
      <dl>
        <dt>Firm initiation</dt><dd><time dateTime={history.firmInitiatedOn}>{history.firmInitiatedOn}</time></dd>
        <dt>FDA posting</dt><dd><time dateTime={history.fdaPostedOn}>{history.fdaPostedOn}</time></dd>
        <dt>openFDA source updated</dt><dd><time dateTime={history.apiVintage}>{history.apiVintage}</time></dd>
      </dl>
      <p>The FDA-listed 510(k) references are filing references only, not evidence of equivalent models, variants, or UDIs.</p>
      <ul aria-label={'Product recall records for event '+history.eventId}>
        {history.records.map(r=><li key={r.cdrhRecordId}>
          <dl>
            <dt>FDA recall number</dt><dd>{r.recallNumber}</dd>
            <dt>FDA-listed 510(k) reference</dt><dd>{r.filed510kReference}</dd>
            <dt>Source location</dt><dd>results[{r.apiResultIndex}] (zero-based) · CDRH {r.cdrhRecordId}</dd>
          </dl>
        </li>)}
      </ul>
      <p><a href={history.sourceUrl} target="_blank" rel="noreferrer">Open FDA event {history.eventId} query (live, new tab)</a></p>
    </details>}
    <details><summary>Show FDA recall source fingerprint</summary>
      <dl><dt>FDA source vintage</dt><dd>{evidence.source.vintage}</dd>
        <dt>SHA-256</dt><dd><code>{evidence.source.sha256}</code></dd></dl>
      <p><a href={evidence.source.url} target="_blank" rel="noreferrer">Open FDA query (live, new tab)</a></p>
    </details>
  </section>;
}
