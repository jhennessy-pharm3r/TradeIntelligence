import type {Route} from './model.ts';

export const twVwfAgStock={
 id:'10790',label:'STA Liatest VWF:Ag',q:'Taiwan notice 10790',ref:'00518',licence:'衛署醫器輸字第021533號',
 date:'2013-02-12',customerKits:1,basicDiLater:'03607450005189',registryRows:[59108,59109],udiRow:636695,
 notice:'https://www.fda.gov.tw/TC/siteListContent.aspx?sid=4275&id=10790',
 pdf:'https://www.fda.gov.tw/tc/includes/GetFile.ashx?id=f636696454592848151#page=1',
} as const;
const aliases=['10790','00518','sta liatest vwf:ag','sta liatest vwf ag','vwf antigen','taiwan notice 10790','03607450005189'];
export function selectTwVwfAgStock(route:Route){
 if(route.record||!['products','regulation'].includes(route.page)||(route.jurisdiction&&route.jurisdiction!=='TW'))return;
 const query=route.q.trim().toLowerCase().replace(/\s+/g,' ');
 if(aliases.includes(query))return twVwfAgStock;
}
