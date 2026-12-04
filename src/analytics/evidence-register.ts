import {dashboardRouteHref} from '../dashboard-route.ts';
import {carryEvidenceRepositoryScope,evidenceRecordDate,readEvidenceRepositoryScope} from './evidence-repository-scope.ts';
import {routeHref,type Claim,type Release,type Route,type Source} from '../model.ts';
import {partnerLeadCoverageFor} from '../partner-lead-evidence.ts';
import {readNetworkFilters} from '../product-network.ts';
import {analyticalFacets,analysisViewHref,parseAnalysisView,type AnalyticalColumn,type AnalyticalRow} from './analytical-table.ts';

export const evidenceViews=['published','sources','held','coverage'] as const;
export type EvidenceView = typeof evidenceViews[number];
export const evidenceTopicNames={organization:'Organization',products:'Products & materials',trade:'Global trade',
  partners:'Trading partners',regulation:'Regulatory exposure',evidence:'Evidence library'};
export const accessLabels:Record<Source['accessMethod'],string>={
  'original-bytes':'Original bytes verified','first-party-record':'Reviewed first-party record','official-index':'Official index; original not verified',
};

const params=(hash:string)=>new URLSearchParams(hash.split('?',2)[1]);
const coverageReturnKey='at-coverage-return';
export const evidenceFindingColumns:AnalyticalColumn[]=[
  {key:'record',label:'Finding',primary:true},{key:'grain',label:'Reported grain'},{key:'publisher',label:'Publisher'},
  {key:'record_date',label:'Documented date'},{key:'status',label:'Evidence status'},
  {key:'topic',label:'Section',defaultVisible:false},{key:'jurisdiction',label:'Issuer jurisdiction',defaultVisible:false},
  {key:'source_class',label:'Source validation',defaultVisible:false},{key:'locator',label:'Source locator',defaultVisible:false},
  {key:'original_id',label:'Original identifier',defaultVisible:false},{key:'source_id',label:'Source ID',defaultVisible:false},
  {key:'date_precision',label:'Date precision',defaultVisible:false},{key:'date_basis',label:'Date basis',defaultVisible:false},
];
export const evidenceSourceColumns:AnalyticalColumn[]=[
  {key:'source',label:'Source',primary:true},{key:'publisher',label:'Publisher'},{key:'source_class',label:'Source validation'},
  {key:'findings',label:'Findings in this page scope'},{key:'retrieved_at',label:'Retrieved at (UTC)'},{key:'rights',label:'Redistribution scope'},
  {key:'source_id',label:'Source ID',defaultVisible:false},{key:'first_locator',label:'One qualifying locator',defaultVisible:false},
  {key:'original_sha256',label:'Original SHA-256',defaultVisible:false},
];
export const evidenceFindingFacets=[{key:'topic',label:'Section'},{key:'grain',label:'Record type'},{key:'jurisdiction',label:'Filter table issuer jurisdiction'},{key:'source_class',label:'Source validation'}];
export const evidenceSourceFacets=[{key:'source_class',label:'Source validation'},{key:'publisher',label:'Publisher'}];
export const evidenceCoverageFacets=[{key:'jurisdiction',label:'Filter registry jurisdiction'},{key:'disposition',label:'Filter review outcome'}];
const controls=(id:string,facets:readonly {key:string}[]=[])=>new Set(
  ['search','sort','direction','size','columns','page',...facets.map(f=>'f-'+f.key)].map(key=>'at-'+id+'-'+key)
);
const tableControls={
  published:controls('published-evidence',evidenceFindingFacets),
  sources:controls('evidence-sources',evidenceSourceFacets),
  held:controls('evidence-held'),
  coverage:controls('evidence-coverage-gaps',evidenceCoverageFacets),
};
const allowedTableControls=new Set(Object.values(tableControls).flatMap(set=>[...set]));
const isTableSearch=(key:string)=>key.endsWith('-search');
type PublishedEvidenceView='published'|'sources';
type CoverageJourney={href:string;action:'inspect'|'return';owner:PublishedEvidenceView;table:URLSearchParams};
const decodeJourneyField=(value:string)=>decodeURIComponent(value.replace(/\+/g,' '));
const validRawSearch=(value:string)=>value.length<=160&&!/[\p{Cc}\p{Cf}]/u.test(value);

function coverageJourneyScope(hash:string,allowedJurisdictions:readonly string[]){
  const [path,raw='']=hash.split('?');
  if(path!=='#/evidence'||hash.indexOf('?')!==hash.lastIndexOf('?')||raw.includes('#'))return;
  const fields=raw?raw.split('&'):[];
  const state=new Map<string,{value:string;raw:string}>();
  for(const field of fields){
    const equals=field.indexOf('=');
    if(equals<1)return;
    let key:string,value:string;
    try{key=decodeJourneyField(field.slice(0,equals));value=decodeJourneyField(field.slice(equals+1));}catch{return;}
    if(!key||state.has(key)||key==='record')return;
    state.set(key,{value,raw:field});
  }
  const rawSearch=state.get('q')?.value??'';
  if(!validRawSearch(rawSearch)||!readNetworkFilters(hash,allowedJurisdictions))return;
  const mode=state.get('at-view')?.value??'published';
  const origin=state.get(coverageReturnKey)?.value;
  const owner=mode==='coverage'?origin:mode;
  if((owner!=='published'&&owner!=='sources')||(mode!=='coverage'&&origin!==undefined))return;
  for(const [key,field] of state){
    if(tableControls[owner].has(key)&&isTableSearch(key)&&!validRawSearch(field.value))return;
  }
  return {mode,owner,state} as const;
}

export function evidenceCoverageOwner(hash:string,allowedJurisdictions:readonly string[]){
  return coverageJourneyScope(hash,allowedJurisdictions)?.owner;
}

function appliedPublishedTable(hash:string,owner:PublishedEvidenceView,rows:readonly AnalyticalRow[]){
  const published=owner==='published';
  const id=published?'published-evidence':'evidence-sources';
  const columns=published?evidenceFindingColumns:evidenceSourceColumns;
  const available=analyticalFacets(rows,published?evidenceFindingFacets:evidenceSourceFacets);
  const applied=parseAnalysisView(hash,id,columns,available);
  return params(analysisViewHref('#/evidence',id,applied,columns));
}

/** Ask the same parser and serializer as the owning table. Only its applied
 * options cross the boundary; raw ineffective values and Coverage-only
 * searches must not leak into the shortcut or the return link. */
export function evidenceCoverageJourney(hash:string,allowedJurisdictions:readonly string[],rows:readonly AnalyticalRow[]):CoverageJourney|null{
  const scope=coverageJourneyScope(hash,allowedJurisdictions);
  if(!scope||!readEvidenceRepositoryScope(hash))return null;
  const table=[...scope.state.keys()].some(key=>tableControls[scope.owner].has(key))
    ?appliedPublishedTable(hash,scope.owner,rows):new URLSearchParams();
  const pending=new Map(table);
  const retained:string[]=[];
  for(const [key,field] of scope.state){
    if(key==='q'||key==='country'){retained.push(field.raw);continue;}
    const applied=pending.get(key);
    if(applied===undefined)continue;
    retained.push(field.value===applied?field.raw:new URLSearchParams([[key,applied]]).toString());
    pending.delete(key);
  }
  if(pending.size)retained.push(new URLSearchParams([...pending]).toString());
  if(scope.mode==='coverage'){
    if(scope.owner==='sources')retained.push('at-view=sources');
    return {action:'return',owner:scope.owner,table,href:carryEvidenceRepositoryScope('#/evidence'+(retained.length?'?'+retained.join('&'):''),hash)};
  }
  return {action:'inspect',owner:scope.owner,table,href:carryEvidenceRepositoryScope('#/evidence?'+[...retained,'at-view=coverage',coverageReturnKey+'='+scope.owner].join('&'),hash)};
}
export function readEvidenceView(hash:string):EvidenceView{
  const view=params(hash).get('at-view');
  return view==='sources'||view==='held'||view==='coverage'?view:'published';
}
export function readSelectedLead(hash:string){return params(hash).get('at-lead')??'';}
export function evidenceViewHref(route:Route,hash:string,view:EvidenceView,lead='',journey?:CoverageJourney|null){
  const target=routeHref({...route,record:''});
  const scoped=params(target);
  const from=readEvidenceView(hash);
  const returning=from==='coverage'&&journey?.action==='return'?journey:undefined;
  const crossingCoverage=(from==='coverage')!==(view==='coverage');
  for(const [key,value] of params(hash)){
    if(!allowedTableControls.has(key))continue;
    const coverageOnly=tableControls.coverage.has(key);
    if(coverageOnly&&(from!=='coverage'||view!=='coverage'))continue;
    if(from==='coverage'&&view!=='coverage'&&!tableControls[view].has(key))continue;
    if((journey&&crossingCoverage)||(returning&&!coverageOnly))continue;
    scoped.set(key,value);
  }
  if(journey&&((crossingCoverage&&(view==='coverage'||view===journey.owner))||(returning&&view==='coverage')))
    for(const [key,value] of journey.table)scoped.set(key,value);
  if(view!=='published')scoped.set('at-view',view);
  if(view==='held'&&lead)scoped.set('at-lead',lead);
  if(view==='coverage'){
    if(lead)scoped.set('at-coverage-gap',lead);
    if(returning)scoped.set(coverageReturnKey,returning.owner);
  }
  return carryEvidenceRepositoryScope(target.split('?',2)[0]+(scoped.size?'?'+scoped.toString():''),hash);
}
const releaseSources=(release:Release)=>new Map(release.sources.map(source=>[source.id,source]));
const dateBasis=(claim:Claim)=>claim.date?'Record date':claim.corporateProfile?.date?'Corporate documented date':null;
const precision=(date:string|null)=>date===null?null:date.length===4?'Year':date.length===7?'Month':'Day';

export function canonicalFindingRows(release:Release,route:Route,visible:readonly Claim[],geography='',scopeHash=''):AnalyticalRow[]{
  const sources=releaseSources(release);
  return visible.flatMap(claim=>{
    const source=sources.get(claim.sourceId);
    if(!source)return [];
    const date=evidenceRecordDate(claim);
    return [{
      id:claim.id,
      cells:{
        record:claim.title,topic:evidenceTopicNames[claim.topic],grain:claim.grain,
        jurisdiction:claim.jurisdiction,record_date:date,date_precision:precision(date),date_basis:dateBasis(claim),
        status:'Documented in pinned release',publisher:source.publisher,source_class:accessLabels[source.accessMethod],
        locator:claim.locator,source_id:source.id,original_id:claim.originalId,
      },
      detail:{href:carryEvidenceRepositoryScope(dashboardRouteHref({...route,record:claim.id},geography),scopeHash),label:'Read source record '+claim.id,openerKey:'analytics:'+claim.id},
    }];
  });
}

export function canonicalSourceRows(release:Release,route:Route,visible:readonly Claim[],scopeHash=''):AnalyticalRow[]{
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
      detail:{href:carryEvidenceRepositoryScope(routeHref({...route,record:ref.id})+'&at-view=sources',scopeHash),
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
