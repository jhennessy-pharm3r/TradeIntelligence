import capture from './tw-licence-runtime.json' with {type:'json'};
import receipt from '../lanes/tw-stago-licence-tudid-20261208/receipt.json' with {type:'json'};

type RegisterRow=typeof capture.registry[number];
type DeviceRow=typeof capture.products[number];
export const taiwanLicenceReceipt=receipt;
export const publishedTaiwanUdiPairs=capture.products.length;

// Interpret the six already-published names for this exact full permit. The
// source audit holds the other two pairs; they are not search keys here.
export const taiwanStaREvolutionPermit='衛署醫器輸字第020967號';
const supplyLabels:Readonly<Record<string,string>>={
 '609144:13607450003601':'STA Owren Koller',
 '609145:13607450003670':'STA CaCl₂',
 '609146:13607450007975':'STA Mini Reducer',
 '609147:13607450008019':'STA Maxi Reducer',
 '609148:13607450008026':'STA Microcups',
 '609150:33607450386692':'STA Cuvettes',
};
export function taiwanFiledSupplyLabel(row:DeviceRow){
 if(row.licence!==taiwanStaREvolutionPermit)return undefined;
 return supplyLabels[row.ordinal+':'+row.basicDi];
}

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
