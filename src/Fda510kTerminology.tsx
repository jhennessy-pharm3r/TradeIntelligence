import receipt from '../lanes/f-i-fda-510k-terminology/receipt.json' with {type:'json'};

const {archiveFormat,apiFieldsReference,capturedOnUtc}=receipt;
const [fileLayout,pdf]=receipt.sources;
const short=archiveFormat.selectedLiteralCode;
const [equivalent,potentialRecall]=apiFieldsReference.selectedLiteralCodes;

export function Fda510kTerminology(){
  return <details className="catalogue-reader">
    <summary>How to read FDA 510(k) dates and codes</summary>
    <p>The <strong>date received</strong> is when FDA received the submission. The <strong>decision date</strong> is when FDA made its decision. The 510(k) number identifies one submission record, not a count of devices. This reference does not fill in any missing dates in the rows shown here.</p>
    <p>Read decision codes in the source that printed them:</p>
    <ul>
      <li>FDA’s Releasable 510(k) file layout labels the short code <code>{short.code}</code> “{short.labelAsPrinted}.”</li>
      <li>The reviewed openFDA fields PDF labels <code>{equivalent.code}</code> “{equivalent.labelAsPrinted}” and <code>{potentialRecall.code}</code> “{potentialRecall.labelAsPrinted}.” It does not define a bare <code>SE</code> in that row.</li>
    </ul>
    <p>These are examples from separate references, not a code conversion. A “Potential Recall” label by itself is not an FDA recall record or action. A dated decision does not show current approval or market status.</p>
    <details>
      <summary>Audit the FDA terminology references</summary>
      <p>Publisher: U.S. Food and Drug Administration. Original bytes checked <time dateTime={capturedOnUtc}>{capturedOnUtc}</time> (UTC); no decision records were added.</p>
      <ul>
        <li><a href={fileLayout.url} target="_blank" rel="noreferrer">FDA file layout (new tab)</a>
          <p>{fileLayout.locator}. FDA marks the format updated <time dateTime={archiveFormat.displayedFormatUpdatedOn}>{archiveFormat.displayedFormatUpdatedOn}</time>. SHA-256: <code>{fileLayout.sha256}</code></p>
        </li>
        <li><a href={pdf.url+'#page='+apiFieldsReference.physicalPage} target="_blank" rel="noreferrer">openFDA fields PDF, page {apiFieldsReference.physicalPage} (new tab)</a>
          <p>{pdf.locator}. Embedded file creation date <time dateTime={apiFieldsReference.embeddedCreationDateUtc}>{apiFieldsReference.embeddedCreationDateUtc}</time> (UTC); publication date not printed. SHA-256: <code>{pdf.sha256}</code></p>
        </li>
      </ul>
    </details>
  </details>;
}
