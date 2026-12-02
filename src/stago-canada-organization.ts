import receipt from '../lanes/b-h-i-stago-canada/receipt.json' with {type:'json'};
import type {Route} from './model.ts';

function sourceFor(key:string){
  const source=receipt.sources.find(row=>row.source===key);
  if(!source)throw new Error('Missing reviewed Canadian company source');
  return source;
}

const [established,affiliate,profile]=receipt.observations;
const rows=[
  {id:'establishment',label:'Reported establishment',dateLabel:'Year reported by Stago',date:String(established.reportedYear),
    subject:established.subjectAsPrinted,statement:established.observation,source:sourceFor(established.source)},
  {id:'affiliate',label:'Dated affiliate statement',dateLabel:'Statement date',date:affiliate.statementDate!,
    subject:affiliate.subjectAsPrinted,otherParty:affiliate.otherPartyAsPrinted,statement:affiliate.observation,source:sourceFor(affiliate.source)},
  {id:'subsidiary',label:'Undated subsidiary profile',dateLabel:'Retrieved on (UTC)',date:profile.capturedOn!,
    subject:profile.subjectAsPrinted,otherParty:profile.otherPartyAsPrinted,statement:profile.observation,source:sourceFor(profile.source)},
] as const;

export const canadaCorporatePublisher=receipt.publisher;

export function canadaCorporateMode(route:Route){
  if(route.page!=='organization'||route.record)return 'none';
  return route.jurisdiction==='CA'?'support':route.jurisdiction===''?'entry':'none';
}

export function canadaCorporateRows(route:Route){
  if(canadaCorporateMode(route)!=='support')return [];
  const q=route.q.trim().toLowerCase();
  return rows.filter(row=>!q||[row.label,row.date,row.subject,row.statement,canadaCorporatePublisher,
    ...('otherParty' in row?[row.otherParty??'']:[])].some(field=>field.toLowerCase().includes(q)));
}
