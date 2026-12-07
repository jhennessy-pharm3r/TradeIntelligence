import type {Route} from './model';
import {selectFdaDeNovoEvidence} from './fda-denovo-evidence';
import {qplusLotRoute} from './quantra-qplus-lot';

export function FdaDeNovoEvidence({route,href}:{route:Route;href:(target:Route)=>string}){
  const row=selectFdaDeNovoEvidence(route);
  if(!row)return null;
  const d=row.decision;
  return <section className="ledger" aria-labelledby="fda-denovo-title">
    <p className="kicker">SEPARATE FDA PATHWAY · SUPPORTING EVIDENCE</p>
    <h2 id="fda-denovo-title">Historical FDA De Novo decision</h2>
    <p>This De Novo record is not counted in the supporting 510(k) list or in published findings, source counts, or exports.</p>
    <article className="catalogue-reader" aria-labelledby="fda-denovo-key">
      <h3 id="fda-denovo-key">{d.decisionKey}</h3>
      <dl>
        <dt>FDA pathway</dt><dd>{row.pathway} (not 510(k))</dd>
        <dt>Device name as printed</dt><dd>{d.deviceNameAsPrinted}</dd>
        <dt>Requester as printed</dt><dd>{d.requesterAsPrinted}</dd>
        <dt>Decision date</dt><dd><time dateTime={d.decisionDate}>{d.decisionDate}</time></dd>
        <dt>FDA decision as printed</dt><dd>{d.decisionAsPrinted}</dd>
        <dt>FDA classification product code</dt><dd>{d.productCodeAsPrinted}</dd>
        <dt>Publisher</dt><dd>{row.publisher}</dd>
      </dl>
      <p>This records what the FDA decided on that date. It does not establish current approval or availability, safety, a catalogue or device-identifier match, ownership, partner roles, site, or shipment activity.</p>
      <p><a href={href(qplusLotRoute())}>Compare separate Japan and Switzerland QPlus lot notices</a>. Those notices do not establish that this FDA decision identifies the lot.</p>
      <details>
        <summary>Audit the original FDA detail</summary>
        <dl>
          <dt>Source locator</dt><dd>{row.source.locator}</dd>
          <dt>Original bytes captured</dt><dd><time dateTime={row.retrievedOn}>{row.retrievedOn}</time></dd>
          <dt>Original detail SHA-256</dt><dd><code>{row.source.sha256}</code></dd>
        </dl>
        <p><a href={row.source.url} target="_blank" rel="noreferrer">Open original FDA De Novo detail (new tab)</a></p>
      </details>
    </article>
  </section>;
}
