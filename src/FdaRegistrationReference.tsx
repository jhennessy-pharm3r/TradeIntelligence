import type {Route} from './model';
import {getFdaRegistrationReference} from './fda-registration-reference';

export function FdaRegistrationReference({route}:{route:Route}){
  const evidence=getFdaRegistrationReference(route);
  if(!evidence)return null;
  return <section className="ledger" aria-labelledby="fda-registration-reference-title">
    <p className="kicker">HISTORICAL U.S. REGULATORY REFERENCE · NOT A COMPANY ASSESSMENT</p>
    <h2 id="fda-registration-reference-title">Registration is not FDA approval</h2>
    <p>{evidence.observations[0]}</p>
    <p>Under the reviewed text, suggesting official approval because an establishment registered or has a registration number is misleading and constitutes misbranding. This is not a finding about any specific representation.</p>
    <p><strong>{evidence.citation}:</strong> Official annual edition revised April 1, 2025. The same section text was checked in the editorial eCFR at April 1, 2025 and November 27, 2026. Those checks do not establish a continuous effective period or current law.</p>
    <p>This reference does not assess any company, device, product authorization, advertisement, compliance, or shipment, and does not change the optional role screen below.</p>
    <details className="catalogue-reader">
      <summary>Audit the archived U.S. source</summary>
      <ul>
        {evidence.sources.map(s=>{
          const library=s.kind==='ecfr-date-point'?'eCFR editorial snapshot':s.kind==='govinfo-pdf'?'GovInfo official annual PDF':'GovInfo official annual XHTML';
          const date=s.annualEditionAsOf??s.requestedAsOf;
          return <li key={s.url}>
            <p>{library} · <time dateTime={date}>{date}</time> · {s.locator}</p>
            <p>Original SHA-256: <code>{s.sha256}</code></p>
            <p><a href={s.url+(s.kind==='govinfo-pdf'?'#page=1':'')} target="_blank" rel="noreferrer">Open {library} {date} (new tab)</a></p>
          </li>;
        })}
      </ul>
    </details>
  </section>;
}
