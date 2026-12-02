import {useRef} from 'react';
import type {Claim,Route,Source} from './model';
import {decisionLabels,decisionRecordUrl} from './decision-policy';
import {modelReviewForDecision} from './fda-named-model-review';
import {FdaNamedModelReview} from './FdaNamedModelReview';
import {decisionLetterFor} from './fda-k212183-letter';
import {Fda510kTerminology} from './Fda510kTerminology';
import {FdaDecisionLetterAudit} from './FdaDecisionLetterAudit';
import {instrumentDocumentFor} from './fda-instrument-documents';
import {FdaInstrumentDocumentAudit} from './FdaInstrumentDocumentAudit';

export function DecisionEvidence({claim,source,route}:{claim:Claim;source:Source;route:Route}){
  const heading=useRef<HTMLHeadingElement>(null);
  const row=claim.decisionScope;
  if(!row)return null;
  const review=modelReviewForDecision(claim,source);
  const letter=decisionLetterFor(route,claim,source);
  const document=instrumentDocumentFor(route,claim,source);
  return <><section className="catalogue-reader" aria-labelledby="decision-record-title">
    <h4 id="decision-record-title" tabIndex={-1} ref={heading}>FDA decision facts in app</h4>
    <dl><dt>510(k) number</dt><dd>{row.kNumber}</dd><dt>Device as named</dt><dd>{row.deviceName}</dd>
      <dt>Applicant as listed</dt><dd>{row.applicant}</dd><dt>Decision date</dt><dd>{row.decisionDate}</dd>
      <dt>FDA decision</dt><dd>{decisionLabels[row.decisionCode]}</dd><dt>FDA product code</dt><dd>{row.productCode}</dd>
      <dt>Submission type</dt><dd>{row.submissionType}</dd></dl>
    <details><summary>Show source archive fingerprint</summary><p>SHA-256: <code>{source.sha256}</code></p></details>
    <p><a href={decisionRecordUrl(row.kNumber)} target="_blank" rel="noreferrer">Open FDA record for {row.kNumber} (new tab)</a></p>
    {route.page==='products'&&<Fda510kTerminology/>}
  </section>
    {letter&&<FdaDecisionLetterAudit letter={letter}/>}
    {document&&<FdaInstrumentDocumentAudit document={document}/>}
    {review&&<FdaNamedModelReview review={review} returnToDecision={()=>heading.current?.focus()}/>}
  </>;
}
