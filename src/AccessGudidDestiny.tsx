import {routeHref,type Route} from './model';
import {supportingAccessGudidEvidence,supportingAccessGudidMode,type SupportingLabel} from './accessgudid-destiny';

function LabelRecord({view}:{view:SupportingLabel}){
  const titleId='supporting-label-'+view.identity.primaryDi;
  return <article className="catalogue-reader" aria-labelledby={titleId}>
    <h3 id={titleId}>{view.identity.brand}{view.scopeLabel&&<> · {view.scopeLabel}</>}</h3>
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
    {view.scopeLabel?
      <p>The filed brand does not link this record to another label or show compatibility. The labeler is not a verified legal-entity match or manufacturer role. The model and catalogue fields are shown as filed, not as a SKU or cross-market identity. These dates do not show authorization, availability, or trade.</p>:
      <p>The labeler string is not a verified legal-entity match or manufacturer role. The model text and missing catalogue number do not establish a SKU, cross-market identity or compatibility. Source dates do not show authorization, current availability, or a shipment.</p>}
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
  </article>;
}

export function AccessGudidDestiny({route}:{route:Route}){
  const mode=supportingAccessGudidMode(route);
  if(mode==='none')return null;
  const entry=mode==='entry';
  const rows=supportingAccessGudidEvidence(route);
  return <section className="ledger" aria-labelledby="supporting-labels-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="supporting-labels-title">AccessGUDID equipment and software labels</h2>
    <p>Selected U.S. public device identifier records. They are not linked here to Stago group entities, vendors, sites or market observations.</p>
    <p><a href={routeHref({...route,jurisdiction:entry?'US':'',record:''})}>
      {entry?'View AccessGUDID label evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {!entry&&<>
      <p>Search compares the displayed identifier, issuing agency, key, brand, as-filed labeler, model text, catalogue number when provided, publisher and record dates literally. These records are not included in the published findings, counts or exports.</p>
      <p role="status">{rows.length} selected {rows.length===1?'label record':'label records'} in view</p>
      {!rows.length?<p className="empty">No selected AccessGUDID records match this search. This is not evidence of absence from AccessGUDID.</p>:
        rows.map(row=><LabelRecord key={row.identity.primaryDi} view={row}/>)}
    </>}
  </section>;
}
