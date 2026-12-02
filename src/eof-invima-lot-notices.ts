import local from '../lanes/f-h-i-j-eof-invima-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export const noticeScopes=[['','All reviewed notices'],['GR','Greece'],['CO','Colombia']] as const;

export function scopedLotNotices(route:Route){
  if(route.page!=='regulation'||route.record||!noticeScopes.some(([code])=>code===route.jurisdiction))return;
  const q=route.q.trim().toLowerCase();
  const inScope=(code:string)=>!route.jurisdiction||route.jurisdiction===code;
  const matches=(fields:string[])=>!q||fields.some(value=>value.toLowerCase().includes(q));
  const {greece:g,colombia:c}=local;
  const greece=inScope(g.jurisdiction)&&matches([
    'Greece',g.publisher,g.id,g.actionType,g.decisionDate,g.postingDate,g.printedLabel,g.lot,g.distributor,
  ])?g:undefined;
  const colombia=inScope(c.jurisdiction)&&matches([
    'Colombia',c.publisher,c.id,c.actionType,c.pdfIssueDate,c.webPublicationDate,c.printedLabel,c.lot,c.ref,...c.importers,
  ])?c:undefined;
  return {retrievedOn:local.retrievedOn,greece,colombia,sharedPrintedLot:greece&&colombia&&greece.lot===colombia.lot?greece.lot:undefined};
}
