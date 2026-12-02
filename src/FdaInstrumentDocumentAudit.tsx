import {instrumentDocumentNames, instrumentDocumentProvenance, type InstrumentDocument} from './fda-instrument-documents';

export function FdaInstrumentDocumentAudit({document}:{document:InstrumentDocument}){
  const {publisher,reviewedOn}=instrumentDocumentProvenance;
  return <section className="catalogue-reader" aria-labelledby="fda-instrument-document-title">
    <h4 id="fda-instrument-document-title">FDA source document for {document.reference}</h4>
    <p>{instrumentDocumentNames[document.type]}. This is supporting evidence for the existing {document.reference} record, not a second decision.</p>
    <details>
      <summary>Read the document audit</summary>
      <dl>
        <dt>Publisher</dt><dd>{publisher}</dd>
        <dt>FDA archive record</dt><dd>{document.record}</dd>
        <dt>Decision date in the archive</dt><dd><time dateTime={document.decisionDate}>{document.decisionDate}</time></dd>
        <dt>Document date</dt><dd>Not established by this audit</dd>
        <dt>Identity evidence</dt><dd>{document.identityEvidence==='printed-510k-and-register-link'?
          'Exact FDA register attachment; the number also appears on the first page.':
          'Exact FDA register attachment; no separate printed-number claim is made for the memorandum.'}</dd>
        <dt>Audit locator</dt><dd>{document.locator}</dd>
        <dt>Original verified</dt><dd>{document.pdfPages} {document.pdfPages===1?'page':'pages'}, {document.pdfBytes.toLocaleString('en-US')} bytes</dd>
        <dt>Original PDF SHA-256</dt><dd><code>{document.pdfSha256}</code></dd>
        <dt>Source checked</dt><dd><time dateTime={reviewedOn}>{reviewedOn}</time></dd>
      </dl>
      <p>This audit does not identify a commercial catalogue reference, show technical content, establish present-day authorization, or rehost the original PDF.</p>
    </details>
  </section>;
}
