import type {Route} from './model';
import {frStatisticalGeocodes} from './fr-statistical-geocodes';

const utcDay=(iso:string)=>iso.slice(0,10);

export function FrStatisticalGeocodes({route}:{route:Route}){
  const view=frStatisticalGeocodes(route);
  if(!view)return null;
  const {source,audit,observations,municipal}=view;
  return <section className="catalogue-reader" aria-labelledby="fr-statistical-geocodes">
    <h3 id="fr-statistical-geocodes">French statistical geocode evidence</h3>
    <p>Insee’s {source.artifactMonth} snapshot supplies statistical address estimates for six reviewed SIRETs. These are not verified operating locations. No coordinates or map points are published here.</p>
    <p>Showing {observations.length} of six reviewed statistical records. Search by the full SIRET, or clear your search to see this fixed cohort. Counts are separate from published findings and exports.</p>
    {!observations.length?<p>No reviewed statistical record matches this exact search. That does not establish absence from the register.</p>:<>
      <p>Insee code 11 means a street matched with confidence and a number was found. Insee may use a same-municipality secondary address or apply a same-municipality correction later. The code does not confirm the underlying address, field accuracy, occupancy or activity.</p>
      <dl>
        <dt>Snapshot stock date</dt><dd><time dateTime={source.snapshotStockDay}>{source.snapshotStockDay}</time></dd>
        <dt>Publisher resource update (UTC)</dt><dd><time dateTime={source.resourceUpdatedUtc}>{utcDay(source.resourceUpdatedUtc)}</time></dd>
        <dt>Retrieval date (UTC)</dt><dd><time dateTime={source.observedOnUtc}>{source.observedOnUtc}</time></dd>
      </dl>
      <p>Source: {source.publisher}, November 2026 Sirene statistical geolocation, adapted here. <a href={source.catalogue} target="_blank" rel="noreferrer">Insee dataset and resource (new tab)</a> · <a href={source.licenceUrl} target="_blank" rel="noreferrer">{source.licence} (new tab)</a>.</p>
      <details>
        <summary>Audit the Insee source and capture limits</summary>
        <dl><dt>Exact resource ID</dt><dd><code>{source.resourceId}</code></dd>
          <dt>Bounded original byte ranges</dt><dd>{audit.scoped206RangesIncludingHeader} ranges, {audit.scoped206BytesIncludingHeader.toLocaleString('en-US')} bytes; {audit.identicalRepeatedRanges} ranges matched on a second capture. The national file and its complete checksum were not verified.</dd>
          <dt>Source dictionary</dt><dd>{audit.dictionaryLocator}. Two captured copies matched each other, but did not match the catalogue checksum.</dd>
        </dl>
      </details>
      <ul aria-label="Reviewed statistical geocode records">
        {observations.map(row=><li key={row.siret}>
          <article className="catalogue-reader" aria-labelledby={'statistical-siret-'+row.siret}>
            <h4 id={'statistical-siret-'+row.siret}>Statistical record for SIRET {row.siret}</h4>
            <p><strong>{row.communeLabel} ({row.communeCode})</strong> · Insee geocoding municipality and quality code {row.qualityCode}.</p>
            <p>{row.limit}</p>
            <details>
              <summary>Audit statistical record {row.siret}</summary>
              <dl>
                <dt>Exact Parquet locator (zero-based)</dt><dd>Row group {row.locator.rowGroup0}, row {row.locator.rowWithinGroup0} within group, file row {row.locator.fileRow0}.</dd>
                <dt>Source coordinate reference</dt><dd>EPSG:{row.epsg}; coordinate values are not published.</dd>
                <dt>Random-placement distance field</dt><dd>{row.randomPlacementDistanceFieldSupplied?'Reported by the source; not a measurement of positional error.':'Not supplied; positional accuracy was not established.'}</dd>
              </dl>
            </details>
            {municipal?.siret===row.siret&&<section aria-labelledby="fr-municipal-entrance">
              <h5 id="fr-municipal-entrance">Separate Asnières municipal entrance record</h5>
              <p>The commune reports a certified entrance for the same civic address, not a SIRET or verified company location. The municipal entrance and Insee estimate report different positions. Neither replaces the other; no coordinate is displayed.</p>
              <dl><dt>Municipal record update</dt><dd><time dateTime={municipal.sourceRowUpdate}>{municipal.sourceRowUpdate}</time></dd>
                <dt>Municipal retrieval date (UTC)</dt><dd><time dateTime={municipal.capturedOnUtc}>{municipal.capturedOnUtc}</time></dd>
              </dl>
              <p>Source: {municipal.publisher}. <a href={municipal.terms} target="_blank" rel="noreferrer">National Address Base and Open Licence (new tab)</a>.</p>
              <details><summary>Audit the separate municipal record</summary>
                <dl><dt>Public address record key</dt><dd><code>{municipal.addressKey}</code></dd>
                  <dt>Municipal file locator</dt><dd>Row {municipal.row1IncludingHeader} including header; position code {municipal.positionCode} (entrance).</dd>
                </dl>
              </details>
            </section>}
          </article>
        </li>)}
      </ul>
    </>}
  </section>;
}
