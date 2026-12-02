import type {DecisionLetter} from './fda-k212183-letter';

export function FdaDecisionLetterAudit({letter}:{letter:DecisionLetter}){
  return <section className="catalogue-reader" aria-labelledby="fda-decision-letter-title">
    <h4 id="fda-decision-letter-title">FDA decision letter: page 1</h4>
    <p>The official letter’s first-page administrative fields corroborate the same historical {letter.reference} decision as archive record {letter.existingArchiveLogicalRecord}. They do not add another decision or establish present-day approval, availability, or a product identity match.</p>
    <details>
      <summary>Read first-page letter evidence</summary>
      <dl>
        <dt>Reference as printed</dt><dd>{letter.reference}</dd>
        <dt>Letter date as printed</dt><dd><time dateTime={letter.letterDate}>{letter.letterDate}</time></dd>
        <dt>Trade/device name line</dt><dd>{letter.deviceNamesAsPrinted}</dd>
        <dt>Publisher</dt><dd>{letter.publisher}</dd>
        <dt>Audit locator</dt><dd>FDA {letter.reference} correspondence, {letter.letter.locator}</dd>
        <dt>Original PDF SHA-256</dt><dd><code>{letter.letter.sha256}</code></dd>
        <dt>Source reviewed</dt><dd><time dateTime={letter.reviewedOn}>{letter.reviewedOn}</time></dd>
      </dl>
      <p>Only the selected administrative fields from page 1 are shown. The fingerprint identifies the original document; the PDF and other pages are not included here.</p>
    </details>
  </section>;
}
