import receipt from '../lanes/e-sds-coverage/receipt.json';
import './catalogue-source-reader.css';

export function SdsIndexCoverage(){
  return <section className="ledger catalogue-reader" aria-labelledby="sds-index-coverage">
    <p className="kicker">DOCUMENT ACCESS · SEPARATE COVERAGE</p>
    <h2 id="sds-index-coverage">Safety Data Sheet source coverage</h2>
    <p>We checked {receipt.indexes.length} original manufacturer indexes. The pinned legacy inventory derived {receipt.upstream.pointerRows} pointer rows across {receipt.upstream.uniqueRefStrings} unique reference strings, with no direct links to individual sheets. These are index counts, not product or document counts.</p>
    <p><strong>{receipt.lookup.individualOriginalsVerified} individual SDS originals verified in this check.</strong> All {receipt.lookup.probes.length} public lookup attempts returned HTTP 503 on {receipt.observedOn}. That limits this check; it does not establish that a sheet is unavailable elsewhere or that a product contains or lacks any material.</p>
    <div className="catalogue-reader-grid">
      {receipt.indexes.map(i=><article className="catalogue-reader-panel" key={i.id} aria-label={i.title}>
        <h3>{i.title}</h3>
        <dl><dt>Index date (page 1)</dt><dd>{i.date}</dd><dt>Language</dt><dd>{i.language}</dd>
          <dt>Index file scope</dt><dd>{i.fileScope}</dd><dt>Jurisdiction</dt><dd>Not asserted</dd>
          <dt>Access verified</dt><dd>Original index PDF, {i.pages} pages</dd></dl>
        <details><summary>Show index fingerprint</summary><p>SHA-256: <code>{i.sha256}</code></p></details>
        <p><a href={i.url} target="_blank" rel="noreferrer">Open original {i.title} (new tab)</a></p>
      </article>)}
    </div>
    <p>Index metadata only. We do not rehost the PDFs or draw conclusions about formulation, authorization, or regulatory status. This coverage is outside the company findings count.</p>
  </section>;
}
