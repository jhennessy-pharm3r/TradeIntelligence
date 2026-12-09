import type {Route} from './model.ts';

export const quantraUnihaFrameworks=[
 {id:'M_2792',market:'239456',kind:'analyzer',lot:22,start:'2023-06-23',end:'2027-05-22',
  title:'Quantra analyzer framework',
  issuer:'https://www.uniha.org/marche/biologie-delocalisee-m-2792',
  sheet:'https://www.uniha.org/marketfiles/fm/M_2792_FM_Biologie_delocalisee_POC2023.pdf'},
 {id:'M_2983',market:'239770',kind:'support',start:'2023-12-01',end:'2027-11-30',
  title:'Quantra supplies and maintenance framework',
  issuer:'https://www.uniha.org/marche/stago-biocare-fourniture-de-consommables-reactifs-et-maintenance-pour-automates-quantrar-m',
  sheet:'https://www.uniha.org/marketfiles/fm/M_2983_FM_Biologie_STAGO.pdf'},
] as const;
export const quantraUnihaHolder='Stago BioCare';
const contextual=['reunion','la reunion','chu de la reunion','quantra uniha','uniha quantra','felix guyon','saint-denis','saint denis'];
export function selectQuantraUnihaFrameworks(route:Route){
 if(route.page!=='products'||route.record||(route.jurisdiction&&route.jurisdiction!=='FR'))return [];
 const q=route.q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
 if(contextual.includes(q)||(route.jurisdiction==='FR'&&q==='quantra'))return [...quantraUnihaFrameworks];
 return quantraUnihaFrameworks.filter(r=>[r.id.toLowerCase(),r.market,'#'+r.market].includes(q));
}
