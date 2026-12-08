import capture from './tw-licence-runtime.json' with {type:'json'};
import receipt from '../lanes/tw-stago-licence-tudid-20261208/receipt.json' with {type:'json'};

type RegisterRow=typeof capture.registry[number];
type DeviceRow=typeof capture.products[number];
export const taiwanLicenceReceipt=receipt;
export const publishedTaiwanUdiPairs=capture.products.length;

function groupByLicence<T extends {licence:string}>(rows:readonly T[]){
 const by=new Map<string,T[]>();
 for(const row of rows){
  const bucket=by.get(row.licence);
  if(bucket)bucket.push(row);else by.set(row.licence,[row]);
 }
 return by;
}

const udi=groupByLicence(capture.products);
const groups=Array.from(groupByLicence(capture.registry),([licence,rows])=>({
 licence, rows, devices:udi.get(licence)??[],
})).sort((a,b)=>a.rows[0].ordinal-b.rows[0].ordinal);
const key=(v:string)=>v.trim().toLowerCase().replace(/\s+/g,' ');
const rowMatches=(row:RegisterRow,q:string)=>[row.product,row.manufacturer,row.applicant].some(s=>key(s).includes(q))||
 q===row.applicantBusinessId||q===key(row.reviewDocumentId)||q===key(row.qsd);
const exactDevice=(row:DeviceRow,q:string)=>q===key(row.basicDi)||q===key(row.model);
function matchesDigitsOnly(q:string){return /^\d+$/.test(q);}
export function selectTaiwanLicenceCohort(query:string){
 const q=key(query).replace(/^taiwan snapshot(?: |$)/,'');
 if(!q)return groups;
 return groups.filter(g=>q===key(g.licence)||
  (matchesDigitsOnly(q)?g.devices.some(d=>exactDevice(d,q))||g.rows.some(r=>q===r.applicantBusinessId):
   g.rows.some(r=>rowMatches(r,q))||g.devices.some(d=>exactDevice(d,q)||key(d.chineseProduct).includes(q))));
}
