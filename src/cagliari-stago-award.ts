import type {Route} from './model.ts';

export const cagliariAward={
  buyer:'Azienda Ospedaliero-Universitaria di Cagliari',
  awardedParty:'Stago Italia Srl unipersonale',
  awardDecision:'627',decisionDate:'2026-07-17',outcomePosted:'2026-09-23',
  tender:'PI024245-26',procurementId:'51694caf-c84a-44ea-82d8-d76d83d1f1b1',
  lot:1,cig:'BA2917C74B',termYears:4,
  awardEurExVat:79280,tenderEurExVat:750000,
  source:{
    url:'https://sardegnacat.regione.sardegna.it/Application/CustomDoc/DettaglioProcedura.asp?ID=158442',
    bytes:47537,sha256:'39755b825942e4a68d02a430eec9878aad11e087ef62edac696417205bf19f5f'
  }
} as const;

export function selectCagliariAward(route:Route){
  if(route.page!=='organization'||route.record||!['','IT'].includes(route.jurisdiction))return;
  const q=route.q.trim().toLowerCase().replace(/\s+/g,' ');
  if([cagliariAward.cig,cagliariAward.tender,cagliariAward.procurementId].some(k=>k.toLowerCase()===q))return cagliariAward;
  if(route.jurisdiction==='IT'&&['stago italia','stago italia srl unipersonale','cagliari award 627'].includes(q))return cagliariAward;
}
