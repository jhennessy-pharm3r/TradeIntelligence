import {Fragment} from 'react';
import type {thrombinoscopeAcquisition} from './thrombinoscope-acquisition';

export function ThrombinoscopeAcquisition({evidence}:{evidence:NonNullable<ReturnType<typeof thrombinoscopeAcquisition>>}){
  return <section className="passport catalogue-reader" aria-labelledby="thrombinoscope-acquisition-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h3 id="thrombinoscope-acquisition-title">Thrombinoscope: reported acquisition</h3>
    <p>Stago reported that <strong>{evidence.reportedAcquirer}</strong> had finalized the acquisition of <strong>{evidence.target}</strong>. The names are as printed.</p>
    <dl>
      {evidence.observations.map(row=><Fragment key={row.label}>
        <dt>{row.label}</dt><dd><time dateTime={row.date}>{row.date}</time> · {row.note}</dd>
      </Fragment>)}
      <dt>Exact legal closing or effective date</dt><dd>Not established</dd>
    </dl>
    <p>The two datelines refer to versions of one issuer statement, not two acquisitions. The combined year-only milestone does not date this transaction or establish any legal entity for Synapse.</p>
    <p>These sources do not establish the transaction form, ownership percentage, control or current owner, business activity, a site, an external partner or a trade link.</p>
    <details>
      <summary>Audit the acquisition sources</summary>
      <p>Three HTML originals checked on <time dateTime={evidence.reviewedOn}>{evidence.reviewedOn}</time> (UTC). Attributed facts only; original pages are not reproduced.</p>
      <dl>{evidence.observations.map(({label,host,source})=><Fragment key={label}>
        <dt>{label} · {host}</dt><dd>{source.locator}. {source.bytes.toLocaleString('en-US')} bytes. SHA-256 <code>{source.sha256}</code></dd>
      </Fragment>)}</dl>
      <p><a href="https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/9942df52c61eea5176b0cfd6765a14563cef2539/lanes/b-i-thrombinoscope-acquisition/receipt.json" target="_blank" rel="noreferrer">Open the pinned source receipt (new tab)</a></p>
    </details>
  </section>;
}
