import {historicalArchiveMonths,historicalDateMatches,historicalSelectionCoverage,history,type HistoryFilter} from './model.ts';

const feiMonths=new Map<string,Set<string>>();
for(const [month,fei] of history.rows){
  const monthFeis=feiMonths.get(month)??new Set<string>();
  monthFeis.add(fei);
  feiMonths.set(month,monthFeis);
}
const selectedFeis=new Set(history.rows.map(row=>row[1]));

/**
 * Date × reported manufacturer FEI only. The reviewed cohort predates and
 * cannot locate or establish actual shipments, filer roles or material origin.
 * Original grouping dimensions deliberately do not redefine this denominator.
 */
export function manufacturerFeiMonthCoverage(filter:HistoryFilter){
  const {status}=historicalSelectionCoverage(filter,0);
  if(status==='unsupported-filter'||status==='period-not-listed')return;
  const dates=historicalArchiveMonths.filter(m=>historicalDateMatches(m.month,filter));
  const reviewed=dates.filter(m=>m.reviewed);
  const scopedFeis=filter.fei?1:selectedFeis.size;
  const listedSlots=dates.length*scopedFeis;
  const unknownSlots=(dates.length-reviewed.length)*scopedFeis;
  const positiveSlots=reviewed.length?reviewed.reduce((n,{month})=>{
    const feis=feiMonths.get(month);
    return n+(filter.fei?Number(feis?.has(filter.fei)??false):(feis?.size??0));
  },0):null;
  return {
    scopedFeis,listedSlots,unknownSlots,positiveSlots,
    noRetainedRowSlots:positiveSlots===null?null:listedSlots-unknownSlots-positiveSlots,
  } as const;
}
