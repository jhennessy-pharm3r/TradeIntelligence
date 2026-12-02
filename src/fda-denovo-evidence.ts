import bundle from '../lanes/d-i-fda-den180017-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function selectFdaDeNovoEvidence(route:Route){
  if(route.page!=='products'||route.jurisdiction!=='US'||route.record)return;
  const q=route.q.trim().toLowerCase();
  const d=bundle.decision;
  const fields=[d.decisionKey,d.requesterAsPrinted,d.deviceNameAsPrinted,d.decisionDate,
    d.decisionAsPrinted,d.productCodeAsPrinted,bundle.pathway];
  if(q&&!fields.some(v=>v.toLowerCase().includes(q)))return;
  return bundle;
}
