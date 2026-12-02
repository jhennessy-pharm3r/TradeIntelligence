import local from '../lanes/d-i-fda-ggn-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function fdaGgnMode(route:Route){
  if(route.page!=='products'||route.record)return 'none';
  if(route.jurisdiction==='US')return 'support';
  return route.jurisdiction===''?'entry':'none';
}

export function fdaGgnEvidence(route:Route){
  if(fdaGgnMode(route)!=='support')return;
  const q=route.q.trim().toLowerCase();
  const {decisions,...provenance}=local;
  const rows=decisions.filter(r=>!q||[r.kNumber,r.applicantAsFiled,r.deviceNameAsFiled,r.decisionDate,
    r.decisionCode,r.submissionType,r.productCode,'Substantially Equivalent']
    .some(field=>field.toLowerCase().includes(q)));
  return {...provenance,rows};
}
