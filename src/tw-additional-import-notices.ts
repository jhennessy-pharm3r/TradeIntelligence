import type {Route} from './model.ts';
import {twDdiJurisdiction} from './tw-ddi-affected-imports.ts';

export const twAdditionalImportNotices=[
 {id:'49233',label:'STA Owren Koller',ref:'00360',di:'13607450003601',diAsFiled:true,permit:'衛署醫器輸字第020967號',
  date:'2025-07-01',lots:['270902'],count:10,unit:'affected units',kind:'Withdrawal notice',
  url:'https://www.fda.gov.tw/TC/siteListContent.aspx?id=49233&sid=4275',
  pdf:'https://www.fda.gov.tw/tc/includes/GetFile.ashx?id=f638869653624705580&type=1#page=1',
  terms:['owren koller','sta owren koller'],
  action:'Taiwan FDA says the named company notified customers on 20 June 2025 and confirmed the affected reagent had already been used.',
  match:'The heading names the STA-R Evolution analyzer, but the affected-item table identifies the reagent. The separate licence specification lists STA-Owren-Koller and the Taiwan UDI record ties REF 00360 to the same parent permit. The 10 are reagent units, not analyzers or a distinct reagent permit.',
  compare:{label:'U.S. FDA notice, event 96937',url:'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfres/res.cfm?id=214063',limit:'U.S. FDA prints the same full lot and device identifier. Its separate in-commerce totals do not allocate the Taiwan units.'}},
 {id:'50338',label:'STA Liatest Free Protein S 2',ref:'00527',di:'03607450005271',diAsFiled:true,permit:'衛署醫器輸字第021395號',
  date:'2026-02-10',lots:['273427','273636'],count:17,unit:'affected units',kind:'Barcode correction',
  url:'https://www.fda.gov.tw/tc/siteListContent.aspx?id=50338&sid=4275',
  pdf:'https://www.fda.gov.tw/tc/includes/GetFile.ashx?id=f639063437586009261&type=1#page=1',
  terms:['free protein s','sta liatest free protein s','sta liatest free protein s 2'],
  action:'Taiwan FDA reports completion on 3 February 2026 and says the other models in the underlying notice were not imported for this action. No per-lot quantities are reported.',
  match:'The audited Taiwan snapshot lists both REF 00527 and the separate REF 00516 under the same parent licence. Only the two REF 00527 lots are counted here.',
  compare:{label:'Swissmedic-hosted manufacturer notice, page 1',url:'https://fsca.swissmedic.ch/mep/api/publications/Vk_20260123_13/documents/0#page=1',limit:'This original names both exact Taiwan lot and device identifier pairs. It does not show that the two lots shipped between Switzerland and Taiwan or that they belong in the U.S. 00516 recall.'}},
 {id:'23666',label:'Asserachrom VWF:CB',ref:'00239',di:'03607450002393',diAsFiled:false,permit:'衛署醫器輸字第023340號',
  date:'2017-06-05',lots:['114710(RE)'],count:2,unit:'affected boxes',kind:'Recovery notice',
  url:'https://www.fda.gov.tw/tc/siteListContent.aspx?id=23666&sid=4275',
  pdf:'https://www.fda.gov.tw/tc/includes/GetFile.ashx?id=f636694262566191149&type=1#page=1',
  terms:['asserachrom','asserachrom vwf:cb','asserachrom vwf cb','114710'],
  action:'Taiwan FDA reports that recovery of the affected boxes was completed on 18 May 2017.',
  match:'The 2017 notice prints the product reference and lot, not a device identifier. The identifier shown here is from a later register snapshot matched by the same permit and REF.',
  compare:{label:'Colombia Invima notice RDR1705-6',url:'https://www.invima.gov.co/alertas-sanitarias/11553/pdf#page=1',limit:'The Colombian notice names the same reference and lot and publishes no quantity or routing.'}},
] as const;
const norm=(q:string)=>q.trim().toLowerCase().replace(/\s+/g,' ');
export function selectTwAdditionalImportNotices(route:Route){
 if(route.record||!['trade','products','regulation'].includes(route.page)||(route.jurisdiction!==''&&route.jurisdiction!==twDdiJurisdiction))return [];
 const q=norm(route.q);
 if(!q)return [];
 return twAdditionalImportNotices.filter(n=>[n.id,'taiwan notice '+n.id,n.label,n.ref,n.di,...n.lots,...n.terms].some(k=>norm(k)===q));
}
