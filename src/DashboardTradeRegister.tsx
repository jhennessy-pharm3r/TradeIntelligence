import {UkHmrcTraderView} from './UkHmrcTraderView';
import {ukHmrcRouteScope} from './uk-hmrc-trade-scope';
import {CanadaMajorImporterView} from './CanadaMajorImporterView';
import {canadaImporterRouteScope} from './ca-major-importer-scope';
import {StagoHistoricalTrade} from './stago-history/StagoHistoricalTrade';
import {AnalyticalTable,useAnalyticalHash,type AnalyticalColumn} from './analytics/AnalyticalTable';
import {dashboardRouteHref} from './dashboard-route';
import {parseRoute,type Release,type Route} from './model';
import {tradeRefusalRows} from './trade-analytics';
import {historicalRouteScope} from './stago-history/params';

const columns:AnalyticalColumn[]=[
  {key:'record',label:'FDA reported manufacturer',primary:true},
  {key:'recordDate',label:'FDA refusal date'},
  {key:'manufacturerFei',label:'Reported manufacturer FEI'},
  {key:'evidenceJurisdiction',label:'Reporting jurisdiction'},
  {key:'publisher',label:'Publisher',defaultVisible:false},
  {key:'locator',label:'Archive locator',defaultVisible:false},
];

export function DashboardTradeRegister({release,route,geography}:{release:Release;route:Route;geography:string}){
  const hash=useAnalyticalHash();
  // Refusal details do not use the supporting readership filters. Keep their
  // allowlisted fields on this same-page drill-through so closing cannot
  // broaden the scoped exports. Preserve conflicting duplicates for fail-closed parsing.
  const supportingScope=new URLSearchParams([...historicalRouteScope(hash),...canadaImporterRouteScope(hash),...ukHmrcRouteScope(hash)]).toString();
  const rows=tradeRefusalRows(release,route).map(row=>{
    const detail=dashboardRouteHref(parseRoute(row.detail.href),geography);
    return {...row,detail:{...row.detail,href:detail+(supportingScope?(detail.includes('?')?'&':'?') +supportingScope:'')}};
  });
  return <><CanadaMajorImporterView releaseId={release.releaseId} country={route.jurisdiction} query={route.q}/><UkHmrcTraderView releaseId={release.releaseId} country={route.jurisdiction} query={route.q}/><StagoHistoricalTrade/><AnalyticalTable id="trade-fda-refusals" title="Published FDA refusal records" rows={rows} columns={columns}
    empty="No FDA refusal line matches this evidence view. This is not evidence of absence."
    scope={{cohort:'canonical',grain:'One row per exact original-byte FDA refusal line',
      releaseId:release.releaseId,context:{evidenceJurisdiction:route.jurisdiction||null,pageSearchApplied:!!route.q},
      limit:'The FDA jurisdiction is not shipment origin. Reported manufacturer FEI is not importer or destination, and no company shipment denominator is published.'}}/></>;
}
