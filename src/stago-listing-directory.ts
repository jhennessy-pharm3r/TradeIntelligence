import type {AnalyticalRow} from './analytics/analytical-table.ts';
import type {Route} from './model.ts';
import data from './stago-listing-directory.runtime.json' with {type:'json'};
import {selectFacilityEvidence} from './fda-facility-evidence.ts';
export function selectListingDirectory(route:Route){
 if(route.page!=='products'||route.record||(route.jurisdiction&&route.jurisdiction!=='US'))return null;
 const verified=new Set(selectFacilityEvidence({page:'organization',jurisdiction:'US',q:'',record:''}).filter(r=>r.kind==='facility').map(r=>r.id));
 const q=route.q.trim().toLowerCase();
 const rows:AnalyticalRow[]=data.rows.map(r=>({id:r.id,cells:{label:r.label,establishment:r.establishment,fei:r.fei,country:r.filedCountry,code:r.code,application:r.application,registration:r.registrationNumber,created:r.createdDates.join('; '),roles:r.reportedRoles.join('; '),source_rows:r.sourceOrdinals.join(', '),index_row:r.sourceIndexOrdinal,occurrences:r.occurrences},...(verified.has(r.facilityRecord)?{detail:{href:'#/organization?country=US&record='+r.facilityRecord,label:'Open FDA facility evidence for '+r.fei+' — '+r.label,openerKey:'listing-directory:'+r.id}}:{})}));
 return rows.filter(row=>!q||Object.values(row.cells).some(v=>v!==null&&String(v).toLowerCase().includes(q)));
}
