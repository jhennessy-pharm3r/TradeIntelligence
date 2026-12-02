import projection from '../lanes/h-i-role-qualification-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function partnerLeadCoverageFor(route:Route){
  if(route.page!=='evidence'||route.q.trim()||route.jurisdiction||route.record)return undefined;
  return projection;
}

export const partnerLeadReceiptHref='https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/'+projection.sourceCommit+
  '/docs/lanes/h-external-role-qualification-cohort.md';
