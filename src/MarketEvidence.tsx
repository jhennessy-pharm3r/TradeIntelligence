import type {Claim,Source} from './model';
export function MarketEvidenceDetails({claim,source}:{claim:Claim;source:Source}){
  const evidence=claim.marketEvidence;
  if(!evidence)return null;
  return <section className="catalogue-reader" aria-labelledby="market-evidence-title">
    <h4 id="market-evidence-title">Source facts in app</h4>
    <dl>{evidence.kind==='corporate-history'?<><dt>Subject as reported</dt><dd>{evidence.subject}</dd>
      <dt>What the date means</dt><dd>{evidence.dateMeaning}</dd></>:<>
      <dt>SFDA report / safety alert no.</dt><dd>{evidence.report} / {evidence.alertNumber}</dd>
      <dt>Published</dt><dd>{evidence.publishedOn}</dd>
      <dt>Device as listed</dt><dd>{evidence.productAsListed}</dd>
      <dt>Manufacturer as listed</dt><dd>{evidence.manufacturerAsListed}</dd>
      <dt>Combined SFDA column</dt><dd>{evidence.combinedRole}</dd>
      <dt>Entity listed in that column</dt><dd>{evidence.entityAsListed}</dd>
      <dt>Affiliation with Stago</dt><dd>Unverified; not counted as an external partner</dd>
    </>}</dl>
    <details><summary>Show source file fingerprint</summary><p>SHA-256: <code>{source.sha256}</code></p></details>
  </section>;
}
