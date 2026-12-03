import receipt from './receipt.json' with {type:'json'};
import y2016 from './2016.json' with {type:'json'};
import y2017 from './2017.json' with {type:'json'};
import y2018 from './2018.json' with {type:'json'};
import y2019 from './2019.json' with {type:'json'};
import y2020 from './2020.json' with {type:'json'};
import y2021 from './2021.json' with {type:'json'};
import y2022 from './2022.json' with {type:'json'};
import y2023 from './2023.json' with {type:'json'};
import y2024 from './2024.json' with {type:'json'};
import y2025 from './2025.json' with {type:'json'};
import y2026 from './2026.json' with {type:'json'};
import type {AnalyticalRow,AnalyticalColumn,AnalyticalFacet} from '../analytics/analytical-table.ts';
import {originalReplay,replayStatus} from './original-replay.ts';

export const shipmentReceipt=receipt;
export const shipmentDataset='shipment-line-observations';
export const shipmentLimit='Upstream-reported FDA archive observations; original-source correspondence is checked only for individually indicated replayed months. Independent selection recall and reuse clearance remain outstanding. Manufacturer FEI and name are reported roles, not proof of ownership, importer of record, physical shipment, specific product, ingredient, tariff or compliance. Repeated source payload rows remain visible.';
type Raw=[string,string,number,number,number,string,string,string,string,string,string,string,string,string,string,string];
const source=[y2016,y2017,y2018,y2019,y2020,y2021,y2022,y2023,y2024,y2025,y2026].flat() as unknown as Raw[];
const byPayload=new Map<string,number>(),byEntry=new Map<string,number>();
let cache:AnalyticalRow[]|undefined;
export const columns:AnalyticalColumn[]=[
  {key:'manufacturer',label:'Reported manufacturer',primary:true},
  {key:'match',label:'Match status'},
  {key:'fei',label:'Manufacturer FEI'},
  {key:'origin',label:'FDA reported origin'},
  {key:'month',label:'Archive month'},
  {key:'code',label:'FDA product code'},
  {key:'entry',label:'FDA entry/doc/line'},
  {key:'locator',label:'Archive member / source row'},
  {key:'year',label:'Archive year',defaultVisible:false},
  {key:'description',label:'FDA code description',defaultVisible:false},
  {key:'manufacturerCountry',label:'Reported manufacturer country',defaultVisible:false},
  {key:'arrival',label:'Reported arrival (as filed)',defaultVisible:false},
  {key:'submission',label:'Reported submission (as filed)',defaultVisible:false},
  {key:'disposition',label:'FDA disposition (as filed)',defaultVisible:false},
  {key:'dispositionDate',label:'Disposition date (as filed)',defaultVisible:false},
  {key:'port',label:'Reported FDA port district',defaultVisible:false},
  {key:'payloadOccurrences',label:'Same payload + row occurrences',defaultVisible:false},
  {key:'entryOccurrences',label:'Same entry/doc/line occurrences',defaultVisible:false},
  {key:'sourceArchive',label:'Official source archive URL',defaultVisible:false},
  {key:'memberSha256',label:'Upstream uncompressed member SHA-256',defaultVisible:false},
  {key:'archiveSha256',label:'Upstream ZIP SHA-256',defaultVisible:false},
  {key:'sourceReplay',label:'Original source check',defaultVisible:false},
];
export const facets:AnalyticalFacet[]=[
  {key:'match',label:'Match status'},{key:'origin',label:'Reported origin'},
  {key:'fei',label:'Reported manufacturer FEI'},{key:'year',label:'Archive year'},
  {key:'code',label:'FDA product code'},{key:'sourceReplay',label:'Original source check'},
];
function member(x:Raw){return receipt.members[x[2]];}
function payloadKey(x:Raw){return member(x)[2]+':'+x[3];}
export function shipmentRows():readonly AnalyticalRow[]{
  if(cache)return cache;
  for(const x of source){
    const k=payloadKey(x);byPayload.set(k,(byPayload.get(k)??0)+1);
    byEntry.set(x[1],(byEntry.get(x[1])??0)+1);
  }
  cache=source.map(x=>{
    const [month,memberName,memberSha256,archiveSha256]=member(x);
    return {id:x[0],cells:{
      manufacturer:x[6],match:x[4]===0?'Exact manufacturer-FEI match':'Manufacturer name review',
      fei:x[5],origin:x[9],month,code:x[7],entry:x[1],locator:memberName+' / row '+x[3],
      year:month.slice(0,4),description:x[8],manufacturerCountry:x[10],
      arrival:x[11],submission:x[12],disposition:x[13],dispositionDate:x[14],port:x[15],
      payloadOccurrences:byPayload.get(payloadKey(x))!,entryOccurrences:byEntry.get(x[1])!,
      sourceArchive:'https://datadashboard.fda.gov/content/sdata/Shipment-Details-'+month+'.zip',
      memberSha256,archiveSha256,sourceReplay:replayStatus(month,archiveSha256),
    }};
  });
  for(const a of originalReplay.archives){
    const verified=cache.filter(r=>r.cells.month===a.month&&r.cells.archiveSha256===a.archiveSha256);
    if(verified.length!==a.selectedFieldLocatorsChecked||verified.filter(r=>r.cells.match==='Exact manufacturer-FEI match').length!==a.feiSelected
      ||verified.filter(r=>r.cells.match==='Manufacturer name review').length!==a.nameReview){cache=undefined;throw Error('Original replay selected observation count mismatch');}
  }
  return cache;
}
export function shipmentScope(q:string,jurisdiction:string){
  if(jurisdiction&&jurisdiction!=='US')return [];
  const term=q.trim().toLowerCase();
  return shipmentRows().filter(row=>!term||row.id.toLowerCase().includes(term)||
    ['manufacturer','fei','origin','manufacturerCountry','month','code','description','entry','disposition','port'].some(k=>String(row.cells[k]).toLowerCase().includes(term)));
}
export function distribution(rows:readonly AnalyticalRow[],key:string){
  const map=new Map<string,number>();
  for(const row of rows){const value=String(row.cells[key]);map.set(value,(map.get(value)??0)+1);}
  return Array.from(map,([value,count])=>({value,count})).sort((a,b)=>b.count-a.count||a.value.localeCompare(b.value));
}
export function shipmentDetailHref(hash:string,id:string){
  const p=new URLSearchParams(hash.split('?',2)[1]);
  p.delete('record');p.set('at-shipment-line',id);
  return '#/trade?'+p.toString();
}
export function shipmentDetailId(hash:string){
  const p=new URLSearchParams(hash.split('?',2)[1]);
  const ids=p.getAll('at-shipment-line');
  return ids.length===1&&/^FDA-STAGO-[a-f0-9]{16}$/.test(ids[0])?ids[0]:'';
}
