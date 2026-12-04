import summary from './stago-fda-event-coverage.runtime.json' with {type:'json'};
import type {Route} from './model';

export function StagoFdaEventCoverage({route}:{route:Route}){
  // This is a fixed source-inventory cohort, not a cross-filterable company count.
  if(route.record||route.q||(route.jurisdiction&&route.jurisdiction!=='US'))return null;
  const c=summary.counts;
  return <section className="catalogue-reader" aria-labelledby="stago-fda-event-coverage-title">
    <h3 id="stago-fda-event-coverage-title">FDA recall and enforcement history</h3>
    <p><strong>{c.verifiedRecallRows} verified product recall records</strong> across {c.verifiedRecallEventIds} reported FDA event IDs. {c.verifiedEnforcementRows} associated enforcement reports describe the same records, not additional events.</p>
    <p>{summary.verifiedScope}</p>
    <p><a data-finding-opener="stago-fda-verified-history" href={summary.verifiedReader}>View verified recall and enforcement details ↗</a></p>
    <details><summary>Source coverage and outstanding research</summary>
      <p>{summary.scope} The figures below reproduce the reviewed inventory snapshot, not a current unresolved total. Later source reviews are shown separately in the facility detail and are not duplicate events.</p>
      <dl><dt>Upstream FDA device recall records</dt><dd>{c.recallRows}</dd><dt>Upstream FDA Enforcement Report records</dt><dd>{c.enforcementRows}</dd><dt>Exact cross-source record pairs</dt><dd>{c.exactCrossSourcePairs}</dd><dt>Recall rows pending review at the inventory snapshot</dt><dd>{c.heldRecallRows}</dd><dt>Enforcement rows pending review at the inventory snapshot</dt><dd>{c.heldEnforcementRows}</dd></dl>
      <p>These source populations overlap and must not be added. Unreviewed rows do not establish additional confirmed events, current recall status, affected facilities or product identifiers.</p>
      <ul>{summary.sourceLinks.map(s=><li key={s.kind}><a href={s.url} target="_blank" rel="noreferrer">Pinned {s.kind==='recall'?'recall':'enforcement'} inventory (new tab)</a></li>)}</ul>
    </details>
  </section>;
}
