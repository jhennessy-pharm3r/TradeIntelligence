import {routeHref,type Route} from './model';
import {selectRollingRefusalCoverage} from './fda-rolling-refusal-coverage';

const number=new Intl.NumberFormat('en-US');
export function FdaRollingRefusalCoverage({route}:{route:Route}){
 const a=selectRollingRefusalCoverage(route);
 if(!a)return null;
 const existing=routeHref({...route,q:'',jurisdiction:'US',record:a.existing.key});
 return <details>
    <summary>November 2026 FDA refusal snapshot</summary>
    <p><strong>{number.format(a.rows)} distinct refusal lines</strong> in the original file, through <time dateTime={a.through}>November 22, 2026</time>. It contains {number.format(a.november)} lines with November dates. The file does not measure the rest of the month.</p>
    <p>The screen used {a.selectedCount} selected and {a.candidateCount} candidate FDA manufacturer IDs. Only the <a href={existing}>existing Tcoag Ireland refusal</a> matched. The updated archive does not add a second refusal.</p>
    <p>This version also has {number.format(Math.abs(a.earlierNetChange))} fewer lines through the earlier October 23 cutoff. Keep the two archive snapshots separate rather than adding their counts.</p>
    <p>This is the Import Refusal Report, not Shipment Details. It does not establish completed shipments, trade volumes, or a customs importer.</p>
    <a href={a.originalUrl} target="_blank" rel="noreferrer">FDA rolling ZIP (may now show a later snapshot)</a>
 </details>;
}
