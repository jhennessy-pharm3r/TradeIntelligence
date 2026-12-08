import type {Route} from './model.ts';

export const freeProteinSRelated=[
 {country:'IE',authority:'Ireland HPRA',kind:'same-manufacturer-notice',id:'RIS-25-0064',date:'2026-01-22',
  url:'https://assets.hpra.ie/data/docs/default-source/product-updates/fsn/field-safety-notices/february-2026/sta-liatest-free-protein-s-6ml_diagnostica-stago-france_advice-regarding-a-device-removal.pdf#page=1',
  sha256:'6f5a3df546b10c9e2464b336b6cb4813767581d96818158167413a4896c2431d'},
 {country:'RO',authority:'Romania ANMDMR',kind:'same-manufacturer-notice',id:'RIS-25-0064',date:'2026-01-22',
  url:'https://www.anm.ro/_/COMUNICARI%20PRIVIND%20SIGURANTA/152.pdf#page=1',
  sha256:'a2532cecb77f4ca9930b64d179368a863eb3345fd099e22bb657cde67b8a89a9'},
 {country:'CO',authority:'Colombia INVIMA',kind:'related-safety-report',id:'39-2026',localReference:'RDI2603-00050',date:'2026-03-19',
  url:'https://www.invima.gov.co/alertas-sanitarias/9026/pdf#page=1',
  sha256:'56967c71628fab24eb88e810dd1661e480cf9ae5fc5f57f6f18575b72b49c750'},
] as const;
const generic=new Set(['free protein s','liatest free protein s','sta liatest free protein s']);
const normalize=(q:string)=>q.trim().toLowerCase().replace(/\s+(?:-|–|—)\s+/g,' ').replace(/\s+/g,' ');
export function selectFreeProteinSRelated(route:Route){
 if(route.record||!['products','regulation'].includes(route.page))return [];
 const q=normalize(route.q);
 return freeProteinSRelated.filter(s=>{
  if(route.jurisdiction&&s.country!==route.jurisdiction)return false;
  if(generic.has(q))return true;
  if(s.kind==='related-safety-report')return q===s.id||q===s.localReference.toLowerCase();
  return q==='ris-25-0064';
 });
}
