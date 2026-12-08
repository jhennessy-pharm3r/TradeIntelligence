import type {Route} from './model.ts';

export const twDdiJurisdiction='TW';
export const twDdiRef='00662';
export const twDdiUdi='03607450006629';
export const twDdiPermit='029598';
export const twDdiPermitCompanion={
 checkedOn:'2026-12-08', licenceAsFiled:'衛部醫器輸字第029598號',
 applicant:'成信新貿易股份有限公司', applicantBusinessId:'86940208',
 manufacturer:'DIAGNOSTICA STAGO S.A.S.', issued:'2017-07-26', expiryAsPrinted:'2027-07-26',
 registerUrl:'https://data.gov.tw/dataset/9576',tudidUrl:'https://data.gov.tw/dataset/151955',
 basicDiOrdinal:232103,
 addresses:[
  {place:'Asnières-sur-Seine',row:66676,qsd:null},
  {place:'Taverny',row:66677,qsd:'QSD4951'},
 ],
} as const;
const notices=[
  {notice:'49657',published:'2025-10-02',maintained:'2025-10-02',lots:['271330','271410'],units:373,
   action:'Removal notice',localAction:'The authority says the named local company notified customers and checked stock on 12 September 2025. It does not state how many units were recovered.',
   url:'https://www.fda.gov.tw/TC/siteListContent.aspx?id=49657&sid=4275'},
  {notice:'50785',published:'2026-05-19',maintained:'2026-05-22',lots:['272742','273230'],units:600,
   action:'Information update',localAction:'The authority says customer notifications ran 24–31 March 2026. It distinguishes this action from removal or replacement, and says the other lots in the underlying notice were not imported domestically.',
   url:'https://www.fda.gov.tw/tc/siteListContent.aspx?id=50785&sid=4275'},
] as const;
const general=['sta-liatest d-di plus','sta liatest d-di plus','taiwan fda',twDdiRef,twDdiUdi,twDdiPermit];
const allowed=(p:Route['page'])=>p==='products'||p==='trade'||p==='regulation';
export function selectTwDdiAffectedImports(route:Route){
 if(route.record||!allowed(route.page)||(route.jurisdiction&&route.jurisdiction!==twDdiJurisdiction))return undefined;
 const q=route.q.trim().toLowerCase().replace(/\s+/g,' ');
 if(!route.jurisdiction&&!q)return route.page==='trade'?{kind:'entry' as const}:undefined;
 const matches=(!q||general.includes(q))?notices:notices.filter(n=>q===n.notice||q==='taiwan notice '+n.notice||n.lots.some(lot=>q===lot));
 return matches.length?{kind:'notices' as const,rows:matches}:undefined;
}
