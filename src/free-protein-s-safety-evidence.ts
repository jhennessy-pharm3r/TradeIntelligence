import type {Route} from './model.ts';
import {freeProteinSRelated} from './free-protein-s-related-notices.ts';

export const freeProteinSSources = [
 {country:'US',authority:'FDA',type:'Class II recall record',id:'Z-1491-2026',date:'2026-03-03',event:'98394',
  url:'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRes/res.cfm?id=218594',sha256:'26286849764102a808f780385fcd589c91231e5409ee6db959a79bd9b903311f'},
 {country:'NL',authority:'Dutch IGJ',type:'Manufacturer notice',id:'RIS-25-0064',date:'2026-01-22',
  url:'https://www.igj.nl/site/binaries/site-content/collections/documents/fsn-2026/03/20/diagnostica-stago-ris-25-0064-sta---liatest-free-protein-s-2ml-and-6ml/fame-2602-00762-diagnostica-stago-ris-25-0064-sta-liatest-free-protein-s-2ml-and-6ml.pdf#page=1',sha256:'b49b19f8c6cade71cdf9c529cfd096a721943be2543e55785c7275dc744dd46e'},
 {country:'CH',authority:'Swissmedic',type:'Manufacturer notice',id:'RIS-25-0064',date:'2026-01-22',
  url:'https://fsca.swissmedic.ch/mep/api/publications/Vk_20260123_13/documents/0#page=1',sha256:'53d5dbe5accec260ce21177027addd72b004752d5e3136ad63792e5c83d9483f'},
 {country:'GB',authority:'UK MHRA',type:'Official index only',id:'2026/001/023/601/017',date:'2026-03-03',
  url:'https://www.gov.uk/drug-device-alerts/field-safety-notices-23-27-february-2026#diagnostica-stago-br-sta---liatest-free-protein-s-2ml-and-6ml',sha256:'c82d4535f2075162442d06274379f395dae56d033e21cf1b85df076cb30eba4d'}
] as const;
export const freeProteinSJurisdictions=[...freeProteinSSources,...freeProteinSRelated].map(s=>s.country);
const affected = [
 ['00516','271971','241001','260131',true], ['00516','272304','241114','260228',false],
 ['00516','272529','241218','260331',false], ['00516','272859','250221','260531',true],
 ['00516','273018','250306','260630',true], ['00516','273426','250430','260831',true],
 ['00516','273635','250604','260930',false], ['00527','272860','250221','260228',false],
 ['00527','273019','250306','260331',false], ['00527','273427','250430','260531',false],
 ['00527','273636','250604','260630',false],
] as const;
export const freeProteinSLots=affected.map(([ref,lot,made,expires,fda])=>({
 ref,lot,fda,udi:`(01)${ref==='00516'?'03607450005165':'03607450005271'}(11)${made}(17)${expires}(10)${lot}(241)${ref}`
}));
const names=new Set(['free protein s','liatest free protein s','sta liatest free protein s','sta liatest free protein s 2','sta liatest free protein s 6']);
const normalize=(q:string)=>q.trim().toLowerCase().replace(/\s+(?:-|–|—)\s+/g,' ').replace(/\s+/g,' ');
export function selectFreeProteinSEvidence(route:Route){
 if(route.record||!['products','regulation'].includes(route.page))return;
 const q=normalize(route.q);
 const named=names.has(q);
 const fdaId=['98394','z-1491-2026'].includes(q);
 const euId=['ris-25-0064','vk_20260123_13'].includes(q);
 const ukId=['38609056','2026/001/023/601/017'].includes(q);
 const restrictedRef=q.endsWith(' s 2')?'00527':q.endsWith(' s 6')?'00516':null;
 const matches=freeProteinSLots.filter(x=>(
  (named&&!restrictedRef)||(restrictedRef===x.ref)||x.ref===q||x.lot===q||x.udi.toLowerCase()===q
 ));
 const identified=named||matches.length>0||fdaId||euId||ukId;
 if(!identified)return;
 const rows=fdaId||euId?freeProteinSLots:matches;
 const reports=freeProteinSSources.flatMap<{source:(typeof freeProteinSSources)[number];rows:typeof freeProteinSLots}>(source=>{
  if(route.jurisdiction&&source.country!==route.jurisdiction)return [];
  if(source.country==='GB')return (ukId||(named&&!restrictedRef))?[{source,rows:[]}]:[];
  if(ukId||(fdaId&&source.country!=='US')||(euId&&source.country==='US')||(q==='vk_20260123_13'&&source.country!=='CH'))return [];
  const scoped=source.country==='US'?rows.filter(row=>row.fda):rows;
  return scoped.length?[{source,rows:scoped}]:[];
 });
 if(!reports.length)return;
 return {reports,compareComplete:!route.jurisdiction&&named&&!restrictedRef};
}
