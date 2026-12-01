import reviewed from '../lanes/c-g-fda-enforcement/enforcement-runtime.json' with {type:'json'};

type RecallAnchor = {
  recallNumber:string; eventId:string; recallingFirm:string;
  initiated:string; posted:string; cfresId:string;
};
type Report = typeof reviewed[number];

const keys=['recallNumber','eventId','recallingFirm','initiated','cdrhId','cdrhPosted','centerDate','issued','vintage','sha256'];
const day=(value:string)=>{
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const parsed=new Date(value);
  return Number.isFinite(+parsed)&&parsed.toISOString().slice(0,10)===value;
};

export function enforcementReportsForRecall(records:readonly RecallAnchor[], reports:readonly Report[]=reviewed){
  if(records.length!==7||reports.length!==records.length)return;
  const anchors=new Map(records.map(r=>[r.recallNumber,r]));
  if(anchors.size!==records.length||new Set(records.map(r=>r.cfresId)).size!==records.length)return;
  const out=new Map<string,Report&{officialUrl:string;locator:string}>();
  for(const r of reports){
    if(!r||Object.keys(r).length!==keys.length||!keys.every(key=>Object.hasOwn(r,key)))return;
    const anchor=anchors.get(r.recallNumber);
    if(!anchor||out.has(r.recallNumber)||!/^Z-\d{4}-\d{4}$/.test(r.recallNumber)||
       anchor.cfresId!==r.cdrhId||anchor.eventId!==r.eventId||anchor.recallingFirm!==r.recallingFirm||
       anchor.initiated!==r.initiated||anchor.posted!==r.cdrhPosted||
       ![r.initiated,r.cdrhPosted,r.centerDate,r.issued,r.vintage].every(day)||
       r.initiated>r.cdrhPosted||r.initiated>r.centerDate||r.centerDate>r.issued||
       r.issued>r.vintage||r.cdrhPosted>r.vintage||typeof r.sha256!=='string'||!/^([a-f0-9]{64})$/.test(r.sha256))return;
    const query=new URLSearchParams({search:`recall_number:"${r.recallNumber}"`,limit:'25'});
    out.set(r.recallNumber,{...r,officialUrl:'https://api.fda.gov/device/enforcement.json?'+query,locator:'results[0] (zero-based)'});
  }
  return out;
}
