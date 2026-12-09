import type {Route} from './model';
import proof from '../lanes/g-fda-national-refusal-2014-2023-recovered-20261209/runtime.json' with {type:'json'};
import all from '../lanes/g-fda-full-refusal-archive-screen-20261209/runtime.json' with {type:'json'};
const n=new Intl.NumberFormat('en-US');
export function FdaRecoveredRefusalArchives({route}:{route:Route}){
 if(route.page!=='trade'||route.record||(route.jurisdiction!==''&&route.jurisdiction!=='US'))return null;
 return <details>
   <summary>Recovered FDA national refusal archives: 2014–2023</summary>
   <p>Both original FDA ZIPs are now available. This later review is separate from the pinned release and from Shipment Details.</p>
   <ul>{proof.periods.map(period=><li key={period.period}>
     <a href={period.archiveUrl} target="_blank" rel="noreferrer">Original FDA archive {period.period}</a>
     {' '}: {n.format(period.uniqueSourceLineKeys)} distinct refusal lines from <time dateTime={period.firstRefusalDate}>{period.firstRefusalDate}</time> to <time dateTime={period.lastRefusalDate}>{period.lastRefusalDate}</time>. {n.format(period.unusableManufacturerFeis)} lines have no usable manufacturer ID.
   </li>)}</ul>
   <p>There were no matches across the {proof.selectedManufacturerFeis} selected and {proof.candidateManufacturerFeisHeld} candidate manufacturer IDs. That does not rule out a refusal recorded without a usable ID or under a different name.</p>
   <p>All {proof.binsMatching} earlier France, Ireland and Germany country-month counts agreed across {proof.binsCompared} comparisons. That does not establish identical row membership. Do not add the earlier country report counts to the national totals.</p>
   <p>These files are not a count of shipments, completed imports, customs importers or trade routes.</p>
   <details>
    <summary>Earlier archives and the six-file screen</summary>
    <p>Across six distinct FDA archive snapshots, the screen reviewed <strong>{n.format(all.distinctSourceLineKeys)} distinct refusal lines</strong> with dates from <time dateTime={all.coverageDates[0]}>{all.coverageDates[0]}</time> to <time dateTime={all.coverageDates[1]}>{all.coverageDates[1]}</time>. Only the two existing manufacturer-ID matches reproduced. A separate name-only lead was held out.</p>
    <ul>{all.earlierPeriods.map(p=><li key={p.period}>{p.period}: {n.format(p.uniqueSourceLineKeys)} lines, separate from the older pinned copies. <a href={p.archiveUrl} target="_blank" rel="noreferrer">FDA source {p.period}</a></li>)}</ul>
    <p>Counts are from the six newer archived copies only. Do not add earlier versions or previous country-report counts.</p>
   </details>
 </details>;
}
