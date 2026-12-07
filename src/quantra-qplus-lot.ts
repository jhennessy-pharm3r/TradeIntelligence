import type {Route} from './model.ts';

const mhlw='https://www.mhlw.go.jp/topics/bukyoku/iyaku/kaisyu/2021/';
const swiss='https://fsca.swissmedic.ch/mep/api/publications/Vk_20210722_23';
export const qplusLot={product:'Quantra QPlus cartridge',ref:'KT-0010',lot:'3000000028'} as const;
export const qplusLotRows=[
 {country:'JP',label:'Japan · MHLW Class II recall',id:'2-10130',initiation:'2021-05-27',publication:'2021-05-31',correction:'2021-07-15',
  dispatch:{start:'2021-05-12',end:'2021-05-19',packs:[{boxes:6,unitsPerBox:10},{boxes:2,unitsPerBox:2}]},
  sources:[
   {label:'Corrected recall notice, sections 1–3 and 6',url:mhlw+'kaisyuu2021-2-10130.html',bytes:3263,sha256:'8d725e918556b06264011a261b2e2c22ae8dfcf77f046730635d45084609bdf2'},
   {label:'MHLW Class II index, row 2-10130',url:mhlw+'rcidx21-2k.html',bytes:92495,sha256:'d39a60c9b19057b3332ef030daecff4adaf91d2ec4dd65e7a7f6896d63a3ddb2'},
  ]},
 {country:'CH',label:'Switzerland · Swissmedic field notice',id:'Vk_20210722_23',letter:'2021-05-26',publication:'2021-07-27',languageUpdate:'2021-08-05',
  sources:[
   {label:'Manufacturer field notice, PDF page 1',url:swiss+'/documents/3#page=1',bytes:380730,sha256:'f46d11620751559e03d664fd3ff12b7ed3213dbb0aeaff4a52745f9ffc67a358'},
   {label:'Swissmedic publication metadata',url:swiss,bytes:568,sha256:'6dc97c8d7e182b39b70e3f365fc21488a7b4eb8227e1860e3b1b33c451e009d2'},
  ]},
] as const;

export const qplusLotRoute=(country=''):Route=>({page:'regulation',jurisdiction:country,q:qplusLot.lot,record:''});
export function selectQplusLot(route:Route){
 if(!['products','regulation'].includes(route.page)||route.record)return null;
 const query=route.q.trim().toLowerCase();
 const isLot=query===qplusLot.lot||query===qplusLot.ref.toLowerCase()||query===qplusLot.product.toLowerCase()||query==='quantra qplus';
 const rows=qplusLotRows.filter(r=>(!route.jurisdiction||route.jurisdiction===r.country)&&(isLot||query===r.id.toLowerCase()));
 return rows.length?rows:null;
}
