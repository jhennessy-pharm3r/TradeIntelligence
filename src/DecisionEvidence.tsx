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
import {decisionFiledNameReferences,filedApplicationHref} from './fda-filed-application-reference';

export function DecisionEvidence({claim,source,route}:{claim:Claim;source:Source;route:Route}){
  const heading=useRef<HTMLHeadingElement>(null);
  const row=claim.decisionScope;
  if(!row)return null;
  const review=modelReviewForDecision(claim,source);
  const letter=decisionLetterFor(route,claim,source);
  const document=instrumentDocumentFor(route,claim,source);
  const filedNames=decisionFiledNameReferences(route,claim,source);
  return <><section className="catalogue-reader" aria-labelledby="decision-record-title">
    <h4 id="decision-record-title" tabIndex={-1} ref={heading}>FDA decision facts in app</h4>
    <dl><dt>510(k) number</dt><dd>{row.kNumber}</dd><dt>Device as named</dt><dd>{row.deviceName}</dd>
      <dt>Applicant as listed</dt><dd>{row.applicant}</dd><dt>Decision date</dt><dd>{row.decisionDate}</dd>
      <dt>FDA decision</dt><dd>{decisionLabels[row.decisionCode]}</dd><dt>FDA product code</dt><dd>{row.productCode}</dd>
      <dt>Submission type</dt><dd>{row.submissionType}</dd></dl>
    <details><summary>Show source archive fingerprint</summary><p>SHA-256: <code>{source.sha256}</code></p></details>
    <p><a href={decisionRecordUrl(row.kNumber)} target="_blank" rel="noreferrer">Open FDA record for {row.kNumber} (new tab)</a></p>
    {filedNames&&<details data-restore-finding-disclosure>
      <summary>Read {filedNames.names.length} FDA filed-name {filedNames.names.length===1?'occurrence':'occurrences'}</summary>
      <p>Each row is a separate archived listing and name occurrence for this exact JPA application reference.
        {' '}The listing snapshot was packaged <time dateTime={filedNames.packagedOn}>{filedNames.packagedOn}</time>. Packaging is not a filing or decision date.
        {' '}These links do not establish product identity, current approval, ownership, production or trade.</p>
      <ul aria-label="FDA filed-name occurrences">
        {filedNames.names.map(name=><li key={name.nameId}>
          <a data-finding-opener={'fda-decision-filed-name:'+name.nameId} href={filedApplicationHref(name.hash,location)} rel="noreferrer">
            {name.label} · listing {name.listingId} · name record {name.nameId}
          </a>
        </li>)}
      </ul>
    </details>}
    {route.page==='products'&&<Fda510kTerminology/>}
  </section>
    {letter&&<FdaDecisionLetterAudit letter={letter}/>}
    {document&&<FdaInstrumentDocumentAudit document={document}/>}
    {review&&<FdaNamedModelReview review={review} returnToDecision={()=>heading.current?.focus()}/>}
  </>;
}
