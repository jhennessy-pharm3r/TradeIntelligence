import type {Route} from './model.ts';
import {reagentRows,reagentRoles,type ReagentEvidenceRow} from './material-assessment/fda-reagent-evidence.ts';

/** Existing reviewed source observations, not additional canonical findings. */
export function historicalReviewGroups(rows:readonly ReagentEvidenceRow[]=reagentRows){
  const groups=new Map<string,ReagentEvidenceRow[]>();
  for(const row of rows){
    const group=groups.get(row.decision_id)??[];
    group.push(row);groups.set(row.decision_id,group);
  }
  return [...groups].map(([decision,observations])=>({decision,observations,source:observations[0]}));
}
const selectionKey='reagent-evidence';
export function historicalReviewHref(decision:string,observation='review'){
  const group=historicalReviewGroups().find(g=>g.decision===decision);
  if(!group||observation!=='review'&&!group.observations.some(r=>r.id===observation))return null;
  return '#/products?'+new URLSearchParams({q:decision,country:'US',[selectionKey]:observation}).toString();
}
export function historicalObservationLabel(row:ReagentEvidenceRow){
  return row.product_family+' · '+row.material_name+' · '+reagentRoles[row.association_role];
}
type Selection={status:'valid';decision:string;rows:ReagentEvidenceRow[];selected:ReagentEvidenceRow|null;explicit:boolean}|{status:'blocked'};
/** Route-scoped exact reader. Do not let ambiguous, stale or conflicting
 * selectors widen the historical cohort. The public research workspace's
 * separate clean-URL and private-input policies are not changed. */
export function readHistoricalReagentSelection(hash:string,route:Route):Selection|null{
  if(route.page!=='products'||route.record)return null;
  const parts=hash.split('?');
  const raw=parts.slice(1).join('?');
  const query=new URLSearchParams(raw);
  const relevant=[...query.keys()].filter(k=>k.toLowerCase()===selectionKey);
  const explicit=relevant.length>0;
  const group=historicalReviewGroups().find(g=>g.decision===route.q.trim().toUpperCase());
  if(!explicit&&!group)return null;
  try{decodeURIComponent(raw);}catch{return {status:'blocked'};}
  if(parts.length>2||parts[0]!=='#/products'||raw.includes('#'))return {status:'blocked'};
  const keys=['q','country',selectionKey];
  if([...query.keys()].some(k=>keys.includes(k.toLowerCase())&&!keys.includes(k))||keys.some(k=>query.getAll(k).length>1))return {status:'blocked'};
  if(query.get('q')?.trim()!==route.q.trim()||(query.get('country')??'')!==route.jurisdiction)return {status:'blocked'};
  if(route.jurisdiction&&route.jurisdiction!=='US')return explicit?{status:'blocked'}:null;
  if(!group)return {status:'blocked'};
  if(explicit&&route.jurisdiction!=='US')return {status:'blocked'};
  const key=query.get(selectionKey);
  const selected=key&&key!=='review'?group.observations.find(r=>r.id===key)??null:null;
  if(explicit&&key!=='review'&&!selected)return {status:'blocked'};
  return {status:'valid',decision:group.decision,rows:selected?[selected]:group.observations,selected,explicit};
}
