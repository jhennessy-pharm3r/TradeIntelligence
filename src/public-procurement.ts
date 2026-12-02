import pharmac from '../lanes/b-h-i-public-procurement-reader/runtime.json' with {type:'json'};
import {utHealthOrderView} from './uthealth-stago-po.ts';
import type {Route} from './model.ts';

export function pharmacProcurementView(route:Route){
  if(route.page!=='products'||route.record||(route.jurisdiction&&route.jurisdiction!==pharmac.jurisdiction))return;
  const q=route.q.trim().toLowerCase();
  const {consultation:c,announcement:a}=pharmac;
  const matches=!q||[
    'Pharmac',pharmac.publisher,'New Zealand',c.supplierAsNamed,a.supplierAsNamed,
    c.pageDate,c.consultationClosingDate,c.proposedListingDate,a.pageDate,a.listingDateAsAnnounced
  ].some(field=>field.toLowerCase().includes(q));
  if(!route.jurisdiction)return matches?{mode:'entry' as const,jurisdiction:pharmac.jurisdiction}:undefined;
  return {mode:'scoped' as const,jurisdiction:pharmac.jurisdiction,process:matches?pharmac:undefined};
}

export function publicProcurementView(route:Route){
  const unitedStates=utHealthOrderView(route), newZealand=pharmacProcurementView(route);
  if(unitedStates||newZealand)return {unitedStates,newZealand};
}
