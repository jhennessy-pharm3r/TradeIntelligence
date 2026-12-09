import type {Route} from './model.ts';

export const anvisaNotificationHistoryCountry = 'BR' as const;
const base='https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=8499&cod_modulo=293&link=S&numeroAto=';
const suffix='&orgao=RE%2FGGTPS%2FANVISA%2FMS&seqAto=000&tipo=RES&valorAno=2025';
export const anvisaWorkcellCancellation = {id:'81457600031',label:'STA Workcell Max',process:'25351.008621/2022-04',kind:'requested',petition:'1190597250'} as const;
export const anvisaNotificationHistory = {
  holder:'Stago Brasil',
  holderId:'22.260.124/0002-20',
  decisions:{
    maintenance:{name:'RE 1.203/2025',issued:'2025-03-27',effective:'2025-03-31',href:base+'00001203'+suffix,
      background:'https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2025/agencia-informa-sobre-adequacoes-ao-novo-regulamento-de-dispositivos-medicos-para-diagnostico-in-vitro'},
    requested:{name:'RE 3.537/2025',issued:'2025-09-11',effective:'2025-09-15',href:base+'00003537'+suffix,
      background:null},
  },
  records:[
    {id:'81457600033',label:'STA - Desorb U',process:'25351.617821/2022-44',kind:'maintenance',petition:null},
    {id:'81457600034',label:'STA® - Cleaner Solution',process:'25351.042902/2023-69',kind:'maintenance',petition:null},
    {id:'81457600054',label:'DT Wash',process:'25351.568022/2023-18',kind:'maintenance',petition:null},
    anvisaWorkcellCancellation,
  ],
  relatedSeparate:{label:'STA Desorb U',holder:'VR Medical',id:'80102510348',process:'25351.389473/2006-90'},
} as const;

const token=(s:string)=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/®/g,'').replace(/[–—]/g,'-').trim().replace(/\s+/g,' ');
export function selectBrazilNotificationHistory(route:Route){
  if(!['products','regulation'].includes(route.page)||route.jurisdiction!==anvisaNotificationHistoryCountry||route.record)return [];
  const q=token(route.q);
  if(!q)return anvisaNotificationHistory.records;
  return anvisaNotificationHistory.records.filter(r=>
    [r.id,r.label,r.process,r.petition??'',anvisaNotificationHistory.decisions[r.kind].name]
    .some(s=>token(s)===q));
}
