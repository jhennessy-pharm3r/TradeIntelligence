import {csvCell} from './evidence-export.ts';

export const registerVersion='public-regulatory-sources-2026-12-03.2';
export const registerAsOf='2026-12-03';
export const jurisdictions={US:'United States',CA:'Canada',GB:'Great Britain',IT:'Italy',TW:'Taiwan',SG:'Singapore',HK:'Hong Kong',KR:'South Korea',EU:'European Union',AU:'Australia',NZ:'New Zealand'} as const;
export const topics={device:'Device records',establishment:'Establishment records',safety:'Safety records',customs:'Customs reference and data',aggregate:'Market statistics',material:'Specialist material topics',restriction:'Trade restrictions',pharma:'Pharmaceutical records'} as const;
export const coverage={replayed:'Original checked · bounded',index:'Catalogue metadata only',rights:'Held · reuse',access:'Held · original access',referral:'Authority pointer only'} as const;
export const automation={adapter:'Bounded parser demonstrated',manual:'Manual review',blocked:'Not eligible in this scope'} as const;
export type SourceRow=Readonly<{
 id:string;title:string;jurisdiction:keyof typeof jurisdictions;authority:string;topic:keyof typeof topics;
 source:string;basis:string;grain:string;identifiers:string;locator:string;edition:string|null;editionMeans:string;
 reviewedOn:string|null;effectiveFrom:string|null;effectiveThrough:string|null;cadence:string;format:string;
 coverage:keyof typeof coverage;automation:keyof typeof automation;rights:string;receipt:string;scope:string;gap:string;next:string;priority:'P0'|'P1';
}>;
export const fields=['id','title','jurisdiction','authority','topic','source','basis','grain','identifiers','locator','edition','editionMeans','reviewedOn','effectiveFrom','effectiveThrough','cadence','format','coverage','automation','rights','receipt','scope','gap','next','priority'] as const satisfies readonly (keyof SourceRow)[];
// Each receipt is linked at a checked immutable tree, not the moving app branch.
const initialReceiptPin='182a7ebe58d504f4bd8e9edd427e37a5527e88cc';
const expansionReceiptPin='dc2a856e39ecb33ab924169a4f2bae4c5c327846';
const receiptPins:Readonly<Record<string,string>>=Object.freeze({
 'docs/lanes/c-g-fda-enforcement-reader.md':initialReceiptPin,
 'docs/lanes/d-j-it-rdm-instruments.md':initialReceiptPin,
 'docs/lanes/d-j-tfda-instruments.md':initialReceiptPin,
 'docs/lanes/i-source-coverage-gaps.md':initialReceiptPin,
 'lanes/c-fda-identity/registration-identity-receipt.json':initialReceiptPin,
 'lanes/d-fda-listings/receipt.json':initialReceiptPin,
 'lanes/d-i-fda-other-510k/receipt.json':initialReceiptPin,
 'lanes/d-j-ca-mdall-canonical/admission.json':initialReceiptPin,
 'lanes/f-administrative/dated-reference.json':initialReceiptPin,
 'lanes/f-administrative/reference.json':initialReceiptPin,
 'lanes/g-shipment-upstream-reconciliation/receipt.json':initialReceiptPin,
 'lanes/i-regulatory-catalogue-expansion/receipt.json':expansionReceiptPin,
 'lanes/i-priority-regulatory-source-context/receipt.json':'711b2dfc5352aa1b05d3cfcda60b278ef7df8355',
 'lanes/j-f-ca-licence-record-scope/receipt.json':initialReceiptPin,
 'lanes/j-i-uk-mhra-pard/receipt.json':initialReceiptPin,
 'lanes/k-i-eu-comext-equipment/receipt.json':initialReceiptPin,
});
export function sourceReceiptUrl(path:string){
 if(!Object.hasOwn(receiptPins,path))throw Error('No reviewed receipt pin for '+path);
 return 'https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/'+receiptPins[path]+'/'+path;
}
const day=(s:string|null)=>s===null||/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
function secure(s:string){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
export function validateSourceMetadata(rows:readonly SourceRow[]){
 const ids=new Set<string>();
 for(const r of rows){
  if(Object.keys(r).length!==fields.length||fields.some(k=>!(k in r))||ids.has(r.id)||! /^[a-z][a-z0-9-]+$/.test(r.id)||
   !Object.hasOwn(jurisdictions,r.jurisdiction)||!Object.hasOwn(topics,r.topic)||!Object.hasOwn(coverage,r.coverage)||!Object.hasOwn(automation,r.automation)||
   !['P0','P1'].includes(r.priority)||!secure(r.source)||!day(r.reviewedOn)||r.effectiveFrom!==null||r.effectiveThrough!==null||
   !/^(?:lanes|docs\/lanes)\/[\w./-]+\.(?:json|md)$/.test(r.receipt)||r.receipt.includes('..')||!Object.hasOwn(receiptPins,r.receipt)||
   (r.coverage==='referral'&&(r.automation!=='manual'||r.edition!==null))||
   (['access','rights'].includes(r.coverage)&&r.automation!=='blocked')||
   (r.automation==='adapter'&&r.coverage!=='replayed')||
   fields.some(k=>['reviewedOn','edition','effectiveFrom','effectiveThrough'].includes(k)&&r[k]===null?false:typeof r[k]!=='string'||!r[k]?.trim()))
   throw Error('Invalid regulatory source metadata: '+r.id);
  ids.add(r.id);
 }
 return rows;
}
export type RegisterFilter={jurisdiction:string;authority:string;topic:string;coverage:string;automation:string;query:string;order:string};
export const blankFilters:RegisterFilter={jurisdiction:'',authority:'',topic:'',coverage:'',automation:'',query:'',order:'title'};
const compare=(a:string,b:string)=>a<b?-1:a>b?1:0;
export function sourceFilter(rows:readonly SourceRow[],f:RegisterFilter){
 const q=f.query.trim().toLowerCase();
 return rows.filter(r=>(['jurisdiction','authority','topic','coverage','automation'] as const).every(k=>!f[k]||f[k]===r[k])&&
 (!q||[r.id,r.title,r.authority,r.grain,r.identifiers,r.locator,jurisdictions[r.jurisdiction],topics[r.topic]].some(t=>t.toLowerCase().includes(q))))
 .sort((a,b)=>(f.order==='priority'?compare(a.priority,b.priority):f.order==='reviewed'?compare(b.reviewedOn??'',a.reviewedOn??''):compare(a.title,b.title))||compare(a.id,b.id));
}
export function coverageMatrix(rows:readonly SourceRow[]){
 const matrix=new Map<string,{jurisdiction:SourceRow['jurisdiction'];authority:string;topic:SourceRow['topic'];counts:Record<keyof typeof coverage,number>}>();
 for(const r of rows){
  const key=JSON.stringify([r.jurisdiction,r.authority,r.topic]);
  if(!matrix.has(key))matrix.set(key,{jurisdiction:r.jurisdiction,authority:r.authority,topic:r.topic,counts:{replayed:0,index:0,rights:0,access:0,referral:0}});
  matrix.get(key)!.counts[r.coverage]++;
 }
 return [...matrix.values()].sort((a,b)=>compare(a.jurisdiction,b.jurisdiction)||compare(a.authority,b.authority)||compare(a.topic,b.topic));
}
export const registerLimit='Counts describe only the selected public source slices. A source not assessed is not evidence of no law or no requirement. Nothing here determines applicability, permission or current regulatory status.';
export function sourceExport(rows:readonly SourceRow[],selectedIds:readonly string[]){
 const include=new Set(selectedIds);
 const output=rows.filter(r=>include.has(r.id)).sort((a,b)=>compare(a.id,b.id))
  .map(r=>({...Object.fromEntries(fields.map(k=>[k,r[k]])) as Record<typeof fields[number],string|null>,receipt_url:sourceReceiptUrl(r.receipt)}));
 return {count:output.length,csv:[['registerVersion','registerAsOf',...fields,'receipt_url'].map(csvCell).join(','),...output.map(r=>
   [registerVersion,registerAsOf,...fields.map(k=>r[k]),r.receipt_url].map(csvCell).join(','))].join('\r\n')+'\r\n',
   json:JSON.stringify({version:registerVersion,asOf:registerAsOf,grain:'one selected public reference-source slice',limit:registerLimit,sources:output},null,2)+'\n'};
}
