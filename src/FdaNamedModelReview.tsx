import {useRef} from 'react';
import type {NamedModelReview} from './fda-named-model-review';
import {decisionRecordUrl} from './decision-policy';

export function FdaNamedModelReview({review,returnToDecision}:{
  review:NamedModelReview;returnToDecision:()=>void;
}){
  const details=useRef<HTMLDetailsElement>(null);
  const [entry,analyzer]=review.decisionEntries;
  const file=review.reviewFile;
  return <section className="catalogue-reader" aria-labelledby="fda-named-model-title">
    <h4 id="fda-named-model-title">FDA review: named analyzer</h4>
    <p>In the FDA review of {review.reviewSubject} ({review.reviewDecision}), page {review.page}, section {review.item} records the addition of <strong>{review.namedAnalyzer}</strong> ({review.analyzerDecision}) as a compatible analyzer in that review.</p>
    <p>{review.analyzerDecision} also lists <strong>{review.notNamedAnalyzer}</strong>. That model is not named in the scoped review item; this does not establish compatibility or incompatibility for it.</p>
    <details ref={details}>
      <summary>Read {review.reviewDecision} review evidence in app</summary>
      <p>This is supporting review evidence for this detail, not a separate finding in the Evidence Library or a statement of current status or compatibility.</p>
      <dl>
        <dt>Review item</dt><dd>{review.reviewDecision} · page {review.page} · section {review.item}</dd>
        <dt>Device as filed on {entry.decision}</dt><dd>{entry.asFiledNames.join(', ')}</dd>
        <dt>{entry.decision} decision date</dt><dd><time dateTime={entry.date}>{entry.date}</time></dd>
        <dt>{analyzer.decision} decision date</dt><dd><time dateTime={analyzer.date}>{analyzer.date}</time></dd>
        <dt>{entry.decision} decision page last updated</dt><dd><time dateTime={entry.pageUpdated}>{entry.pageUpdated}</time></dd>
        <dt>{analyzer.decision} decision page last updated</dt><dd><time dateTime={analyzer.pageUpdated}>{analyzer.pageUpdated}</time></dd>
        <dt>Review item or publication date</dt><dd>Not established by the checked records. No effective date is inferred.</dd>
      </dl>
      <details>
        <summary>Show review PDF fingerprint</summary>
        <dl>
          <dt>Retrieved</dt><dd><time dateTime={file.retrievedOn}>{file.retrievedOn}</time></dd>
          <dt>Bytes</dt><dd>{file.bytes.toLocaleString('en-US')}</dd>
          <dt>SHA-256</dt><dd><code>{file.sha256}</code></dd>
          <dt>PDF file metadata, created</dt><dd><time dateTime={file.createdAt}>{file.createdAt}</time></dd>
          <dt>PDF file metadata, modified</dt><dd><time dateTime={file.modifiedAt}>{file.modifiedAt}</time></dd>
        </dl>
      </details>
      <p><a href={file.url+'#page='+review.page} target="_blank" rel="noreferrer">Open original FDA review, page {review.page} (new tab)</a></p>
      <p><a href={decisionRecordUrl(entry.decision)} target="_blank" rel="noreferrer">Open FDA decision entry for {entry.decision} (new tab)</a></p>
      <button type="button" onClick={()=>{if(details.current)details.current.open=false;returnToDecision();}}>
        Return to {analyzer.decision} decision facts
      </button>
    </details>
  </section>;
}
