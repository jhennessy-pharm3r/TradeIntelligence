import type {Route} from './model.ts';

export const workcellContext={
 california:[
  {id:'OPM-0726',component:'Long Track'},
  {id:'OPM-0727',component:'Short Track'},
  {id:'OPM-0728',component:'Transfer Module'},
  {id:'OPM-0729',component:'Dispatcher'},
  {id:'OPM-0730',component:'Output Module'},
  {id:'OPM-0731',component:'Loading Module'},
 ],
 approvalDate:'2024-07-29',codeCycle:2022,manufacturer:'Diagnostica Stago, Inc.',applicant:'EASE LLC',
 index:'https://hcai.ca.gov/facilities/building-safety/preapproval-programs/opm/#opm-list-by-certification-number',
 frenchInterview:'https://www.stago.fr/media/217/#page=1',
 cofrac:'https://tools.cofrac.fr/annexes/pdet0/8-3436_pds.pdf#page=18',
 reportedTracks:1,reportedAnalyzers:2,
 brCatalogue:'https://www.stago-br.com/sites/stago_br/files/2025-12/CATALOGO%202024_rev5_Dezembro2025.pdf#page=10',
 brCatalogueAsPrinted:'814576000331',brExactDecisionId:'81457600031',
 brDecision:'https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&cod_menu=8499&cod_modulo=293&link=S&numeroAto=00003537&orgao=RE%2FGGTPS%2FANVISA%2FMS&seqAto=000&tipo=RES&valorAno=2025',
} as const;
const normalize=(value:string)=>value.trim().replace(/\s+/g,' ').toUpperCase();
export function selectWorkcellSourceContext(route:Route){
 if(route.record||(route.page!=='products'&&route.page!=='regulation'))return null;
 const q=normalize(route.q),country=route.jurisdiction;
 const known=workcellContext.california.filter(x=>x.id===q);
 if(known.length)return country&&country!=='US'?null:{ca:known,fr:false,br:false};
 if(q===workcellContext.brExactDecisionId)return country&&country!=='BR'?null:{ca:[],fr:false,br:true};
 if(q!=='STA WORKCELL MAX'&&q!=='WORKCELL MAX')return null;
 const view={ca:!country||country==='US'?workcellContext.california:[],fr:!country||country==='FR',br:!country||country==='BR'};
 return view.ca.length||view.fr||view.br?view:null;
}
