import {selectClaimMetric} from './intelligence-metrics';
import {type Claim,type Release,type Route,routeHref,summarizeEvidence} from './model';
import './executive-coverage.css';

export function ExecutiveCoverage({release,route,visible}:{release:Release;route:Route;visible:Claim[]}){
  const href=(page:Route['page'])=>routeHref({...route,page,record:''});
  const count=(topic:Claim['topic'])=>selectClaimMetric('published-findings',visible,topic).value;
  const noun=(n:number,one:string,many:string)=>n+' '+(n===1?one:many);
  const filtered=!!(route.q||route.jurisdiction);
  const findings=(n:number)=>n?noun(n,'documented finding','documented findings'):
    filtered?'No findings match these filters':'No findings in this release';
  const refusalLines=summarizeEvidence(visible).refusalLines;
  const trade=release.tradeCoverage;
  return <section className="ledger executive-coverage" aria-labelledby="executive-coverage-title">
    <p className="kicker">PUBLIC EVIDENCE COVERAGE</p>
    <h2 id="executive-coverage-title">What we found, and what’s still unknown</h2>
    <p>{filtered?'The company findings below reflect your search and jurisdiction filters.':'The company findings below cover the full evidence release, not all Stago activity.'}</p>
    <ul>
      <li><p><a href={href('organization')}>Organization</a>: {findings(count('organization'))}. A complete list of Stago’s legal entities, owners and sites is not established.</p></li>
      <li><p><a href={href('products')}>Products &amp; materials</a>: {findings(count('products'))}. The evidence does not establish the full product range, formulations or where products are sold today.</p></li>
      <li><p><a href={href('trade')}>FDA refusals and trade coverage</a>: {refusalLines?noun(refusalLines,'FDA refusal line','FDA refusal lines'):
        filtered?'No FDA refusal lines match these filters':'No FDA refusal lines in this release'}.
        {trade.shipmentRowsInRelease===0?' Shipment volumes and refusal rates are not measured.':''}</p>
        <p className="coverage-note">Across the release, regardless of filters: {trade.refusalGroupsReplayed} of {trade.refusalGroupsAttempted} attempted FDA refusal archive groups were replayed.</p></li>
      <li><p><a href="#/regulatory-sources">Regulatory and customs source coverage</a>: Official source metadata and links only. Company filters do not apply; no Stago product or shipment is classified. Product-specific tariff assessment requires a verified product classification, customs origin, destination, date and applicable legal provision.</p></li>
    </ul>
    <p className="coverage-audit">No matching record does not prove no activity, exposure or obligation. <a href={href('evidence')}>Check sources in the Evidence Library</a>.</p>
  </section>;
}
