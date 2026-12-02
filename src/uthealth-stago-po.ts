import local from '../lanes/d-h-i-uthealth-stago-po-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

// Exact reviewed fields only. A search match is navigation, never an identity join.
export function utHealthOrderView(route:Route){
  if(route.page!=='products'||route.record||
    (route.jurisdiction!==''&&route.jurisdiction!==local.evidenceJurisdiction))return;
  const q=route.q.trim().toLowerCase();
  const matches=!q||[
    'PO '+local.poNumberAsPrinted,local.equipmentDescriptorAsPrinted,local.buyerAsPrinted,
    local.supplierAsPrinted,local.approvedOn,local.reportMonth,
  ].some(field=>field.toLowerCase().includes(q));
  if(!route.jurisdiction)return matches?{mode:'entry' as const,jurisdiction:local.evidenceJurisdiction}:undefined;
  return {mode:'scoped' as const,jurisdiction:local.evidenceJurisdiction,order:matches?local:undefined};
}
