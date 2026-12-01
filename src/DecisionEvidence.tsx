import type {Claim,Source} from './model';
import {decisionLabels,decisionRecordUrl} from './decision-policy';

export function DecisionEvidence({claim,source}:{claim:Claim;source:Source}){
  const row=claim.decisionScope;
  if(!row)return null;
  return <section className="catalogue-reader" aria-labelledby="decision-record-title">
    <h4 id="decision-record-title">FDA decision facts in app</h4>
    <dl><dt>510(k) number</dt><dd>{row.kNumber}</dd><dt>Device as named</dt><dd>{row.deviceName}</dd>
      <dt>Applicant as listed</dt><dd>{row.applicant}</dd><dt>Decision date</dt><dd>{row.decisionDate}</dd>
      <dt>FDA decision</dt><dd>{decisionLabels[row.decisionCode]}</dd><dt>FDA product code</dt><dd>{row.productCode}</dd>
      <dt>Submission type</dt><dd>{row.submissionType}</dd></dl>
    <details><summary>Show source archive fingerprint</summary><p>SHA-256: <code>{source.sha256}</code></p></details>
    <p><a href={decisionRecordUrl(row.kNumber)} target="_blank" rel="noreferrer">Open FDA record for {row.kNumber} (new tab)</a></p>
  </section>;
}
