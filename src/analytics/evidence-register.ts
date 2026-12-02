import {dashboardRouteHref} from '../dashboard-route.ts';
import {routeHref,type Claim,type Release,type Route,type Source} from '../model.ts';
import {partnerLeadCoverageFor} from '../partner-lead-evidence.ts';
import type {AnalyticalRow} from './analytical-table.ts';

export const evidenceViews=['published','sources','held','coverage'] as const;
export type EvidenceView = typeof evidenceViews[number];
export const evidenceTopicNames={organization:'Organization',products:'Products & materials',trade:'Global trade',
  partners:'Trading partners',regulation:'Regulatory exposure',evidence:'Evidence library'};
export const accessLabels:Record<Source['accessMethod'],string>={
  'original-bytes':'Original bytes verified','first-party-record':'Reviewed first-party record','official-index':'Official index; original not verified',
};

const params=(hash:string)=>new URLSearchParams(hash.split('?',2)[1]);
export function readEvidenceView(hash:string):EvidenceView{
  const view=params(hash).get('at-view');
  return view==='sources'||view==='held'||view==='coverage'?view:'published';
}
export function readSelectedLead(hash:string){return params(hash).get('at-lead')??'';}
export function evidenceViewHref(route:Route,hash:string,view:EvidenceView,lead=''){
  const target=routeHref({...route,record:''});
  const scoped=params(target);
  for(const [key,value] of params(hash))if(key.startsWith('at-')&&!['at-view','at-lead','at-coverage-gap'].includes(key))scoped.set(key,value);
  if(view!=='published')scoped.set('at-view',view);
  if(view==='held'&&lead)scoped.set('at-lead',lead);
  if(view==='coverage'&&lead)scoped.set('at-coverage-gap',lead);
  return target.split('?',2)[0]+(scoped.size?'?'+scoped.toString():'');
}
const releaseSources=(release:Release)=>new Map(release.sources.map(source=>[source.id,source]));
const dateOf=(claim:Claim)=>claim.date??claim.corporateProfile?.date??null;
const dateBasis=(claim:Claim)=>claim.date?'Record date':claim.corporateProfile?.date?'Corporate documented date':null;
const precision=(date:string|null)=>date===null?null:date.length===4?'Year':date.length===7?'Month':'Day';

export function canonicalFindingRows(release:Release,route:Route,visible:readonly Claim[],geography=''):AnalyticalRow[]{
  const sources=releaseSources(release);
  return visible.flatMap(claim=>{
    const source=sources.get(claim.sourceId);
    if(!source)return [];
    const date=dateOf(claim);
    return [{
      id:claim.id,
      cells:{
        record:claim.title,topic:evidenceTopicNames[claim.topic],grain:claim.grain,
        jurisdiction:claim.jurisdiction,record_date:date,date_precision:precision(date),date_basis:dateBasis(claim),
        status:'Documented in pinned release',publisher:source.publisher,source_class:accessLabels[source.accessMethod],
        locator:claim.locator,source_id:source.id,original_id:claim.originalId,
      },
      detail:{href:dashboardRouteHref({...route,record:claim.id},geography),label:'Read source record '+claim.id,openerKey:'analytics:'+claim.id},
    }];
  });
}

export function canonicalSourceRows(release:Release,route:Route,visible:readonly Claim[]):AnalyticalRow[]{
  const linked=new Map<string,Claim[]>();
  for(const claim of visible){
    const same=linked.get(claim.sourceId);
    if(same)same.push(claim);else linked.set(claim.sourceId,[claim]);
  }
  return release.sources.flatMap(source=>{
    const records=linked.get(source.id);
    if(!records?.length)return [];
    const ref=records[0];
    return [{
      id:source.id,
      cells:{
        source:source.title,publisher:source.publisher,source_class:accessLabels[source.accessMethod],
        findings:records.length,retrieved_at:source.retrievedAt,rights:'Link only',
        source_id:source.id,first_locator:ref.locator,original_sha256:source.sha256,
      },
      detail:{href:routeHref({...route,record:ref.id})+'&at-view=sources',
        label:'Open one qualifying finding for '+source.title,openerKey:'analytics:source:'+source.id},
    }];
  });
}

export function heldEvidenceRows(route:Route):AnalyticalRow[]{
  const evidence=partnerLeadCoverageFor(route);
  if(!evidence)return [];
  return evidence.leads.map(lead=>({
    id:lead.id,
    cells:{
      lead:lead.name,status:'Held; not a verified external partner',role:lead.role,
      source_count:lead.sources.length,sources:lead.sources.map(source=>source.publisher).join('; '),
      reviewed_on:evidence.reviewedOn,context:lead.context,
    },
    detail:{href:evidenceViewHref(route,'','held',lead.id),label:'Read supporting source checks for '+lead.name},
  }));
}
