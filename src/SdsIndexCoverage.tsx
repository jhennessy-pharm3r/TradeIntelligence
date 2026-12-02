import pointerBreakdown from './sds-index-pointer-breakdown.json';
import receipt from './sds-coverage-public.json' with {type:'json'};
import './catalogue-source-reader.css';

export function SdsIndexCoverage(){
  return <section className="ledger catalogue-reader" aria-labelledby="sds-index-coverage">
    <p className="kicker">DOCUMENT ACCESS · SEPARATE COVERAGE</p>
    <h2 id="sds-index-coverage">Safety Data Sheet source coverage</h2>
    <p>We checked {receipt.indexes.length} original manufacturer indexes. The pinned legacy inventory derived {receipt.pointerRows} pointer rows across {receipt.uniqueRefStrings} unique reference strings, with no direct links to individual sheets. These are index counts, not product or document counts.</p>
    <p>{pointerBreakdown.sameStringInBoth} exact reference strings appear in both indexes. {pointerBreakdown.stagoOnlyStrings} appear only in the Stago index and {pointerBreakdown.biocytexOnlyStrings} only in the BioCytex index. This is a string comparison, not evidence of shared products.</p>
    <p>{pointerBreakdown.suffixUsRows} pointers carry a literal US suffix ({pointerBreakdown.suffixUsDistinctStrings} distinct strings). The suffix does not establish U.S. availability, jurisdiction, or shipment.</p>
    <p><strong>{receipt.individualOriginalsVerified} individual SDS originals verified in this check.</strong> Observed HTTP 503 for {receipt.http503Observed} of {receipt.lookupAttempts} public lookup attempts from this environment on {receipt.observedOn}. That limits this check; it does not establish that a sheet is unavailable elsewhere or that a product contains or lacks any material.</p>
    <div className="catalogue-reader-grid">
      {receipt.indexes.map(i=>{
        const pointers=pointerBreakdown.indexes.find(index=>index.id===i.id);
        return <article className="catalogue-reader-panel" key={i.id} aria-label={i.title}>
        <h3>{i.title}</h3>
        <dl><dt>Index date (page 1)</dt><dd>{i.date}</dd><dt>Language</dt><dd>{i.language}</dd>
          <dt>Index file scope</dt><dd>{i.fileScope}</dd><dt>Jurisdiction</dt><dd>Not asserted</dd>
          <dt>Access verified</dt><dd>Original index PDF, {i.pages} pages</dd>
          {pointers&&<><dt>Index pointer rows</dt><dd>{pointers.pointerRows} total ({pointers.pages.map(p=>`page ${p.page}: ${p.pointerRows}`).join('; ')})</dd></>}</dl>
        <details><summary>Show index fingerprint</summary><p>SHA-256: <code>{i.sha256}</code></p></details>
        <p><a href={i.url} target="_blank" rel="noreferrer">Open original {i.title} (new tab)</a></p>
      </article>;})}
    </div>
    <p>Index metadata only. We do not rehost the PDFs or draw conclusions about formulation, authorization, or regulatory status. This coverage is outside the company findings count.</p>
  </section>;
}
