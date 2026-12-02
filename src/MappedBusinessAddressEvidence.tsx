import {routeHref} from './model';
import type {MappedBusinessAddress} from './mapped-business-address';
import './mapped-business-address.css';

export function MappedBusinessAddressEvidence({view}:{view:MappedBusinessAddress}){
  const {source,point}=view;
  return <section className="catalogue-reader mapped-business-address" aria-labelledby="mapped-business-address-title">
    <p className="kicker">SUPPORTING ADDRESS OBSERVATION</p>
    <h4 id="mapped-business-address-title">Mapped business-address evidence</h4>
    <p><strong>{view.street} {view.houseNumber}, {view.municipality}</strong>. The German GeoBasis NRW source assigns class {point.placementCode}: an official house-number point inside the source’s mapped building geometry. This separate German address record matches the address as filed with the U.S. FDA; it is not a map of the facility. The match uses municipality, street and house number; the NRW point record does not give a postal code.</p>
    <p><strong>Site use is unknown.</strong> The point does not establish building occupancy, current onsite activity, an operating footprint, a surveyed location or hazard exposure. It adds nothing to site counts, the country navigator, maps or exports.</p>
    <p><a href={routeHref(view.companyRoute)} data-finding-opener={'mapped-address:'+view.companyRoute.record}>
      Open the separate Stago company-reported site record
    </a> (opens German evidence and clears the search). That company record reports its own address, not the point’s location or accuracy.</p>
    <details>
      <summary>Read the original point and provenance</summary>
      <dl>
        <dt>Publisher</dt><dd>{source.publisher}, Germany</dd>
        <dt>Source key</dt><dd>{point.oid}</dd>
        <dt>Original row</dt><dd>{source.member}, data record {point.record.toLocaleString('en-US')} (one-based, no header)</dd>
        <dt>Original projected grid</dt><dd>{point.datum} / {point.grid} ({point.crs}), {point.unit}</dd>
        <dt>Easting (source)</dt><dd>{point.easting}</dd>
        <dt>Northing (source)</dt><dd>{point.northing}</dd>
        <dt>Positional limits</dt><dd>{point.decimals} decimal places are the source encoding, not positional accuracy. Measured horizontal accuracy is not supplied. This source panel preserves the original grid. The Atlas uses a separately checked display transformation, not a new survey.</dd>
        <dt>ALKIS secondary dataset revision</dt><dd><time dateTime={source.secondaryDatasetRevision}>{source.secondaryDatasetRevision}</time>. This dates the underlying data used for the building reference, not this point, building or its use.</dd>
        <dt>ZIP member packaging date</dt><dd><time dateTime={source.memberPackagingDate}>{source.memberPackagingDate}</time> (timezone not stated)</dd>
        <dt>Original captured</dt><dd><time dateTime={source.capturedOn}>{source.capturedOn}</time> UTC</dd>
        <dt>Original archive SHA-256</dt><dd><code>{source.archiveSHA256}</code></dd>
        <dt>Original member SHA-256</dt><dd><code>{source.memberSHA256}</code></dd>
      </dl>
      <p>Reuse: {source.licence}. <a href={source.licenceURL} target="_blank" rel="noreferrer">Read the licence (new tab)</a>.</p>
      <ul>
        <li><a href={source.catalogueURL} target="_blank" rel="noreferrer">Open the GeoBasis NRW dataset catalogue (new tab)</a></li>
        <li><a href={source.formatURL+'#page=3'} target="_blank" rel="noreferrer">Read the placement definition (new tab)</a></li>
        <li><a href={source.formatURL+'#page=5'} target="_blank" rel="noreferrer">Read the source date definition (new tab)</a></li>
        <li><a href={source.archiveURL} target="_blank" rel="noreferrer">Open the original NRW ZIP (new tab)</a></li>
      </ul>
    </details>
  </section>;
}
