import type {ReviewedHistoricalFdaFirm} from './historical-fda-firm-evidence';

const reviewedReceipt='https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/3cc7c8066c93b1e50380d528ab4e6162895253a8/lanes/c02-us-tcoag-historical-fei/README.md';

export function HistoricalFdaFirmEvidence({entry}:{entry:ReviewedHistoricalFdaFirm}){
  return <section className="catalogue-reader" aria-labelledby="historical-fda-firm-title">
    <h4 id="historical-fda-firm-title">Historical FDA recalling-firm evidence</h4>
    <p>A later source check confirmed the firm and FEI that FDA reported in this dated record. It does not verify a manufacturing role, current registration or an operating site.</p>
    <dl>
      <dt>Recalling firm as reported</dt><dd>{entry.asReportedFirm}</dd>
      <dt>Reported FDA FEI</dt><dd>{entry.fei}</dd>
      <dt>Firm initiation date</dt><dd><time dateTime={entry.firmInitiatedOn}>{entry.firmInitiatedOn}</time></dd>
      <dt>FDA posting date</dt><dd><time dateTime={entry.fdaPostedOn}>{entry.fdaPostedOn}</time></dd>
      <dt>Source</dt><dd>U.S. Food and Drug Administration · CDRH record {entry.cdrhRecordId}</dd>
      <dt>openFDA source updated</dt><dd><time dateTime={entry.apiVintage}>{entry.apiVintage}</time></dd>
    </dl>
    <p><a href={reviewedReceipt} target="_blank" rel="noreferrer">Open the reviewed FDA evidence notes (new tab)</a></p>
  </section>;
}
