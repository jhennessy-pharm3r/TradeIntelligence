import {history,emptyFilter,selectHistory,summarizeHistory,historyHref} from './model.ts';
import {selectFacilityEvidence} from '../fda-facility-evidence.ts';

const roster=selectFacilityEvidence({page:'organization',jurisdiction:'US',q:'',record:''});
// Exact FDA identifiers are navigation anchors, never an ownership or physical-site join.
export function historicalFeiProfile(fei:string){
 if(!Object.hasOwn(history.labels.fei,fei))return null;
 const rows=selectHistory({...emptyFilter,fei});if(!rows.length)return null;
 const stats=summarizeHistory(rows),months=[...stats.by.month.keys()].sort();
 const record=roster.find(r=>r.fei===fei);
 return {fei,lineObservations:stats.total,groupedRows:rows.length,archiveMonthCount:months.length,firstMonth:months[0],lastMonth:months.at(-1)!,originCount:stats.by.origin.size,codeCount:stats.by.code.size,
   readerState:record?.kind??'outside-weekly-cohort',facilityHref:record?'#/organization?country=US&record='+record.id:null,
   tradeHref:historyHref('#/trade',{...emptyFilter,fei})};
}
