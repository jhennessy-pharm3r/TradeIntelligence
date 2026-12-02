import {routeHref,type Route} from './model';
import {destinyEvidence,destinyMode} from './accessgudid-destiny';

export function AccessGudidDestiny({route}:{route:Route}){
  const mode=destinyMode(route);
  if(mode==='none')return null;
  const entry=mode==='entry';
  const view=destinyEvidence(route);
  return <section className="ledger" aria-labelledby="destiny-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="destiny-title">AccessGUDID: Destiny MAX Analyzer</h2>
    <p>One U.S. public device identifier record. It is not linked to a Stago group entity, vendor, site or market observation.</p>
    <p><a href={routeHref({...route,jurisdiction:entry?'US':'',record:''})}>
      {entry?'View Destiny MAX identifier evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {!entry&&<>
      <p>Search compares the displayed identifier, issuing agency, key, brand, as-filed labeler, model text, publisher and record dates literally. This record is not included in the published findings, counts or exports.</p>
      {!view?<p className="empty">The selected AccessGUDID record does not match this search. This is not evidence of absence from AccessGUDID.</p>:<article className="catalogue-reader" aria-labelledby="destiny-branded-record">
        <h3 id="destiny-branded-record">{view.identity.brand}</h3>
        <dl>
          <dt>Primary DI</dt><dd>{view.identity.primaryDi}</dd>
          <dt>Issuing agency</dt><dd>{view.identity.issuingAgency}</dd>
          <dt>Public record key</dt><dd><code>{view.identity.publicDeviceRecordKey}</code></dd>
          <dt>Labeler name as filed</dt><dd>{view.identity.reportedLabeler}</dd>
          <dt>Version or model text as filed</dt><dd>{view.identity.versionModelNumber}</dd>
          <dt>Catalogue number</dt><dd>{view.identity.catalogNumber??'Explicitly null in the original record'}</dd>
          <dt>Device publication date</dt><dd><time dateTime={view.identity.devicePublishDate}>{view.identity.devicePublishDate}</time></dd>
          <dt>Public version</dt><dd>{view.identity.publicVersionNumber}, dated <time dateTime={view.identity.publicVersionDate}>{view.identity.publicVersionDate}</time></dd>
          <dt>Publisher</dt><dd>{view.publisher}</dd>
        </dl>
        <p>The labeler string is not a verified legal-entity match or manufacturer role. The model text and missing catalogue number do not establish a SKU, cross-market identity or compatibility. Source dates do not show authorization, current availability, or a shipment.</p>
        <details>
          <summary>Audit the original record</summary>
          <dl>
            <dt>Original locator</dt><dd>{view.access.locator}</dd>
            <dt>Retrieved on (UTC)</dt><dd><time dateTime={view.observedOn}>{view.observedOn}</time></dd>
            <dt>Original-byte check</dt><dd>Both exact selectors returned the same {view.access.bytes.toLocaleString('en-US')} bytes.</dd>
            <dt>Original SHA-256</dt><dd><code>{view.access.sha256}</code></dd>
          </dl>
          <p><a href={view.access.diUrl} target="_blank" rel="noreferrer">Open original by primary DI (new tab)</a> · <a href={view.access.keyUrl} target="_blank" rel="noreferrer">Open original by public record key (new tab)</a></p>
          <p>Selected public facts only. No original body or agency endorsement. <a href={view.termsUrl} target="_blank" rel="noreferrer">NLM terms (new tab)</a></p>
        </details>
      </article>}
    </>}
  </section>;
}
