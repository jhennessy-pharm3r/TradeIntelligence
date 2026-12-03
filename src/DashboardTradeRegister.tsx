import {ShipmentLineRegister} from './trade-lines/ShipmentLineRegister';
import {AnalyticalTable,type AnalyticalColumn} from './analytics/AnalyticalTable';
import {dashboardRouteHref} from './dashboard-route';
import {parseRoute,type Release,type Route} from './model';
import {tradeRefusalRows} from './trade-analytics';

const columns:AnalyticalColumn[]=[
  {key:'record',label:'FDA reported manufacturer',primary:true},
  {key:'recordDate',label:'FDA refusal date'},
  {key:'manufacturerFei',label:'Reported manufacturer FEI'},
  {key:'evidenceJurisdiction',label:'Reporting jurisdiction'},
  {key:'publisher',label:'Publisher',defaultVisible:false},
  {key:'locator',label:'Archive locator',defaultVisible:false},
];

export function DashboardTradeRegister({release,route,geography}:{release:Release;route:Route;geography:string}){
  const rows=tradeRefusalRows(release,route).map(row=>({...row,detail:{
    ...row.detail,href:dashboardRouteHref(parseRoute(row.detail.href),geography),
  }}));
  return <><ShipmentLineRegister q={route.q} jurisdiction={route.jurisdiction}/><AnalyticalTable id="trade-fda-refusals" title="Published FDA refusal records" rows={rows} columns={columns}
    empty="No FDA refusal line matches this evidence view. This is not evidence of absence."
    scope={{cohort:'canonical',grain:'One row per exact original-byte FDA refusal line',
      releaseId:release.releaseId,context:{evidenceJurisdiction:route.jurisdiction||null,pageSearchApplied:!!route.q},
      limit:'The FDA jurisdiction is not shipment origin. Reported manufacturer FEI is not importer or destination, and no company shipment denominator is published.'}}/></>;
}
