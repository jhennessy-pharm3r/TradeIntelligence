import {archiveCoverageMetric} from '../archive-coverage-metrics.ts';
import {shipmentArchiveCurrent} from '../shipment-archive-current.ts';
import data from './runtime.json' with {type:'json'};
import {historicalDimensions,historicalFields,historicalParam,readHistoricalParam} from './params.ts';
export type HistoryRow=[month:string,fei:string,origin:string,code:string,disposition:string,lines:number];
export type HistoryFilter={year:string;month:string;fei:string;origin:string;code:string;disposition:string};
export const history={...data,rows:data.rows as HistoryRow[]};
export const emptyFilter:HistoryFilter={year:'',month:'',fei:'',origin:'',code:'',disposition:''};
const reviewedMonths=new Set(history.months.map(m=>m.month));
/** Publisher inventory fixes the requested denominator. A receipt outside the pinned
 * grouped projection is not usable manufacturer coverage until that projection includes it. */
export const historicalArchiveMonths=[...new Set([
 ...shipmentArchiveCurrent.months.map(m=>m.month),...archiveCoverageMetric.current.newlyListed,
])].sort().map(month=>({month,reviewed:reviewedMonths.has(month)}));
export const historicalArchiveYears=[...new Set(historicalArchiveMonths.map(m=>m.month.slice(0,4)))];
const filterValues={fei:new Set(history.rows.map(r=>r[1])),origin:new Set(history.rows.map(r=>r[2])),code:new Set(history.rows.map(r=>r[3])),disposition:new Set(history.rows.map(r=>r[4]))};

/** Only the first delimiter starts the query; URLSearchParams consumes that one. */
function splitHistoryHash(hash:string):[path:string,query:string]{
 const delimiter=hash.indexOf('?');
 return delimiter<0?[hash,'']:[hash.slice(0,delimiter),hash.slice(delimiter)];
}

export function parseHistory(hash:string):HistoryFilter{
 const [,query]=splitHistoryHash(hash),p=new URLSearchParams(query),result={...emptyFilter};
 // Keep unsupported explicit values distinct from “All”, without echoing arbitrary input.
 result.year=readHistoricalParam(p,'year',v=>/^\d{4}$/.test(v));
 result.month=readHistoricalParam(p,'month',v=>/^\d{4}-(?:0[1-9]|1[0-2])$/.test(v));
 for(const k of historicalDimensions)result[k]=readHistoricalParam(p,k,v=>filterValues[k].has(v));
 return result;
}

export function historicalDateMatches(m:string,f:Pick<HistoryFilter,'year'|'month'>){
 return (!f.year||m.slice(0,4)===f.year)&&(!f.month||m===f.month);
}

function hasUnsupportedHistoricalDimension(f:Partial<HistoryFilter>){
 return historicalDimensions.some(k=>{const v=f[k];return !!v&&!filterValues[k].has(v);});
}

const selectedArchivePeriods=(f:Pick<HistoryFilter,'year'|'month'>)=>
 historicalArchiveMonths.filter(m=>historicalDateMatches(m.month,f));

export function historicalSelectionCoverage(f:Pick<HistoryFilter,'year'|'month'>&Partial<HistoryFilter>,matchingObservations:number){
 const listed=selectedArchivePeriods(f);
 const reviewed=listed.filter(m=>m.reviewed).length;
 return {listedMonths:listed.length,reviewedMonths:reviewed,unreviewedMonths:listed.length-reviewed,
   status:hasUnsupportedHistoricalDimension(f)?'unsupported-filter':!listed.length?'period-not-listed':!reviewed?'archive-not-covered':matchingObservations>0?'observed':'zero-in-reviewed-selection'} as const;
}
export function historyHref(hash:string,filter:HistoryFilter){const [path,q]=splitHistoryHash(hash),p=new URLSearchParams(q);for(const k of historicalFields){p.delete(historicalParam(k));if(filter[k])p.set(historicalParam(k),filter[k]);}return path+(p.size?'?'+p:'');}
export function selectHistory(f:HistoryFilter){if(hasUnsupportedHistoricalDimension(f))return [];return history.rows.filter(([m,fei,o,c,d])=>historicalDateMatches(m,f)&&(!f.fei||fei===f.fei)&&(!f.origin||o===f.origin)&&(!f.code||c===f.code)&&(!f.disposition||d===f.disposition));}
/** The source projection has one row per archive/FEI/origin/code/disposition.
 * Never sum duplicated group keys (even identical values) or an invalid weight.
 * This does not deduplicate original occurrences across different archives. */
export function assertUniqueHistoryGroups(rows:readonly HistoryRow[]){
 const seen=new Set<string>();
 for(const row of rows){const key=JSON.stringify(row.slice(0,5));if(row.length!==6||!Number.isSafeInteger(row[5])||row[5]<=0||seen.has(key))throw Error('Invalid or duplicate historical archive group');seen.add(key);}
}
export function summarizeHistory(rows:HistoryRow[]){
 assertUniqueHistoryGroups(rows);
 const by={month:new Map<string,number>(),year:new Map<string,number>(),fei:new Map<string,number>(),origin:new Map<string,number>(),code:new Map<string,number>(),disposition:new Map<string,number>()};
 let total=0;for(const [m,fei,o,c,d,n] of rows){total+=n;const keys={month:m,year:m.slice(0,4),fei,origin:o,code:c,disposition:d};for(const k of Object.keys(keys) as (keyof typeof keys)[]){const v=keys[k],map=by[k];map.set(v,(map.get(v)??0)+n);}}
 const rank=(m:Map<string,number>)=>[...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 return {total,by,rank:{fei:rank(by.fei),origin:rank(by.origin),code:rank(by.code),disposition:rank(by.disposition)}};
}
export function historyCsv(rows:HistoryRow[]){assertUniqueHistoryGroups(rows);const cell=(x:string|number)=>'"'+String(x).replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')+'"';return ['archive_month,reported_manufacturer_fei,reported_origin,fda_product_code,fda_disposition,archive_line_observations,evidence_tier,upstream_commit',...rows.map(r=>[...r,'reviewed-upstream',history.upstreamCommit].map(cell).join(','))].join('\r\n')+'\r\n';}


/** Additive export for a reviewed selection. A rows-only CSV cannot preserve
 * its denominator when a reviewed month has no matching group rows. */
export function historyExportReceipt(f:HistoryFilter){
 const rows=selectHistory(f),occurrences=summarizeHistory(rows).total;
 const status=historicalSelectionCoverage(f,occurrences).status;
 if(status!=='observed'&&status!=='zero-in-reviewed-selection')return;
 const periods=selectedArchivePeriods(f);
 const inventory=archiveCoverageMetric.current;
 return {
  schema_version:'stago-fda-archive-aggregate-1',
  dataset:'historical-fda-manufacturer-archive-aggregates',
  status,
  selected_filters:{
   archive_year:f.year||null,archive_month:f.month||null,reported_manufacturer_fei:f.fei||null,
   reported_origin:f.origin||null,fda_product_code:f.code||null,fda_disposition:f.disposition||null,
  },
  coverage:{
   listed_months:periods.map(m=>m.month),
   reviewed_months:periods.filter(m=>m.reviewed).map(m=>m.month),
   unknown_months:periods.filter(m=>!m.reviewed).map(m=>m.month),
  },
  grouped_row_count:rows.length,archive_line_observations:occurrences,
  provenance:{
   evidence_tier:'reviewed-upstream',upstream_commit:history.upstreamCommit,
   upstream_receipt_url:'https://github.com/jhennessy-pharm3r/ImportDemo/blob/'+history.upstreamCommit+'/data/stago/historical/coverage.json',
   publisher_inventory_reviewed_on:inventory.reviewedOn,publisher_inventory_source_url:inventory.sourceUrl,
   publisher_inventory_sha256:inventory.sourceSha256,
  },
  row_grain:'One group per archive filename month, reported manufacturer FEI, reported origin, FDA commodity code and FDA disposition.',
  limits:[
   'Group weights count archive occurrences, including repeated payloads across archives. They are not distinct FDA entry/document/line identifiers, unique shipments, or a company shipment volume.',
   'Unknown months are outside the reviewed selection, not zero. A reviewed zero means only that no observations matched these filters in the reviewed months.',
   'Manufacturer FEI and reported origin are as reported, not proof of historical ownership, importer role, physical activity or customs legal origin. This is not an independent original archive replay or a refusal-rate denominator.',
  ],
  rows:rows.map(([archive_month,reported_manufacturer_fei,reported_origin,fda_product_code,fda_disposition,archive_line_observations])=>({
   archive_month,reported_manufacturer_fei,reported_origin,fda_product_code,fda_disposition,archive_line_observations,
   evidence_tier:'reviewed-upstream',upstream_commit:history.upstreamCommit,
  })),
 } as const;
}
