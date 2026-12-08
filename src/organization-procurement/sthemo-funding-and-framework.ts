import type {Route} from '../model.ts';

export const sthemoContextRecords=[
 {kind:'research-award',country:'US',id:'303750',label:'sThemO 301 Analyzer',awarder:'Diagnostica Stago',
  period:['2025-06-25','2026-10-31'],announcedUsd:69842,
  original:'https://scholars.duke.edu/grant/303750',support:'https://medicine.duke.edu/news/new-funding-awards-june-2025'},
 {kind:'research-award',country:'US',id:'306805',label:'sThemO 301 Analyzer Part B',awarder:'Diagnostica Stago, Inc.',
  period:['2025-10-20','2026-04-30'],announcedUsd:50947,
  original:'https://scholars.duke.edu/grant/306805',support:'https://medicine.duke.edu/news/new-funding-awards-october-2025'},
 {kind:'purchasing-framework',country:'FR',id:'M_2391',lot:6,label:'sthemO 301',holder:'STAGO DIAGNOSTICA',
  period:['2023-10-12','2027-10-11'],
  original:'https://www.uniha.org/marche/solutions-dhemostase-m-2391',
  support:'https://www.uniha.org/marketfiles/fm/M_2391_FM_Biologie_HEMOSTASE.pdf#page=2'},
] as const;
const normalize=(value:string)=>value.trim().toLowerCase().replace(/\s+/g,' ');
export function selectSthemoContexts(route:Route){
 if(route.record||!['products','organization'].includes(route.page))return [];
 const query=normalize(route.q);
 if(!query)return [];
 const sharedModel=query==='sthemo 301';
 return sthemoContextRecords.filter(row=>{
  if(route.jurisdiction&&row.country!==route.jurisdiction)return false;
  if(sharedModel)return true;
  if(row.kind==='research-award')return [row.id,normalize(row.label),'duke sthemo 301','duke university'].includes(query);
  return [row.id.toLowerCase(),'m_2391 lot 6','uniha sthemo 301'].includes(query);
 });
}
