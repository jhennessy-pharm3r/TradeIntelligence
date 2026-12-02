import type {canadaCatalogueModule} from './ca-catalogue-module';

export function CanadaCatalogueModule({evidence}:{evidence:NonNullable<ReturnType<typeof canadaCatalogueModule>>}){
  const {publisher,row,source,capturedOnUtc,comparatorPages}=evidence;
  return <section className="catalogue-reader" aria-labelledby="canada-catalogue-module-title">
    <p className="kicker">SUPPORTING BIBLIOGRAPHY · NOT IN PUBLISHED COUNTS</p>
    <h4 id="canada-catalogue-module-title">Canada-hosted Stago catalogue</h4>
    <p>{publisher} prints <strong>REF {row.referenceAsPrinted} · {row.designationAsPrinted}</strong> in the “To order” table on physical PDF page {row.physicalPdfPage}.</p>
    <dl>
      <dt>Source language</dt><dd>{source.language}</dd>
      <dt>Printed edition date</dt><dd>{source.printedEditionDateVerified??'Not verified'}</dd>
    </dl>
    <p>Canada identifies the source host, not an asserted market. This is separate from the 2024 U.S.-hosted and 2025 North America catalogue rows above. The shared REF does not establish model equivalence, Canadian market authorization or current availability.</p>
    <p>The comparison index says {comparatorPages} pages; the checked original has {source.physicalPages} physical pages. The reason for the difference is unknown. Only the cover and selected item page were checked.</p>
    <details>
      <summary>Audit the Canada-hosted catalogue source</summary>
      <dl>
        <dt>Cover title</dt><dd>{source.bibliographicTitleOnCover}</dd>
        <dt>Comparison index edition key</dt><dd><code>{source.editionKeyFromComparator}</code> (not a printed edition date)</dd>
        <dt>Embedded file creation date</dt><dd><time dateTime={source.embeddedCreationDate}>{source.embeddedCreationDate}</time> (not a publication date)</dd>
        <dt>Source location</dt><dd>Physical page {row.physicalPdfPage} · {row.sourceLocation}</dd>
        <dt>Original checked</dt><dd><time dateTime={capturedOnUtc}>{capturedOnUtc}</time> (UTC) · {source.bytes.toLocaleString('en-US')} bytes</dd>
        <dt>Original SHA-256</dt><dd><code>{source.sha256}</code></dd>
      </dl>
      <p><a href="https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/0736d5d590447e007adf03ff08a6500459ad0f51/lanes/d-i-ca-catalogue-module/receipt.json" target="_blank" rel="noreferrer">Open the pinned source receipt (new tab)</a></p>
    </details>
  </section>;
}
