import type {Release} from './model.ts';
import {materialEvidence} from './material-evidence.ts';
import {reagentRoles,reagentRows} from './material-assessment/fda-reagent-evidence.ts';
import {nodeLabels,type EvidenceNode,type LinkKind,type NodeKind,type Product360Graph} from './product-360.ts';

// Independent from evidence country, geography, free-text search and assessment jurisdiction.
export const investigationKeys={company:'stago-company',product:'stago-product',material:'stago-material'} as const;
export type InvestigationDimension=keyof typeof investigationKeys;
export type InvestigationSelection=Readonly<Partial<Record<InvestigationDimension,string>>>;
type ScopeProblem='invalid-fragment'|'ambiguous-key'|'invalid-value'|'unknown-selection';
export type InvestigationScope=
  |{status:'unfiltered'}
  |{status:'selected';selection:InvestigationSelection}
  |{status:'blocked';problem:ScopeProblem};
const dimensions=Object.keys(investigationKeys) as InvestigationDimension[];
const byKey=new Map<string,InvestigationDimension>(dimensions.map(d=>[investigationKeys[d],d]));
// Standalone public research and external source readers own their own URL policy.
const supportedPath=/^#\/(?:overview|organization|products|trade|partners|regulation|evidence|global-network)$/;
const validId=(id:unknown):id is string=>typeof id==='string'&&id.length>0&&id.length<=500&&
  /^[\p{L}\p{M}\p{N}_./!~*'()%:-]+$/u.test(id)&&!/%(?![0-9A-Fa-f]{2})/.test(id);
const decode=(s:string)=>decodeURIComponent(s.replace(/\+/g,' '));

function tokenize(hash:string){
  const i=hash.indexOf('?'),path=!hash?'#/overview':i<0?hash:hash.slice(0,i),raw=i<0?'':hash.slice(i+1);
  if(!supportedPath.test(path)||raw.includes('?')||raw.includes('#'))return null;
  const tokens:{raw:string;rawValue:string|null;key:string;dimension:InvestigationDimension|undefined}[]=[];
  for(const parameter of raw.split('&').filter(Boolean)){
    const equals=parameter.indexOf('=');
    let key:string;
    try{key=decode(equals<0?parameter:parameter.slice(0,equals));}catch{return null;}
    tokens.push({raw:parameter,rawValue:equals<0?null:parameter.slice(equals+1),key,dimension:byKey.get(key.toLowerCase())});
  }
  return {path,tokens};
}

/** Legacy views keep their own parsing behavior unless an investigation key is present. */
export function hasInvestigationParameters(hash:string):boolean{
  const i=hash.indexOf('?');
  if(i<0)return false;
  return hash.slice(i+1).split(/[&?#]/).some(part=>{
    const key=part.split('=',1)[0];
    try{return byKey.has(decode(key).toLowerCase());}catch{return /^stago-(?:company|product|material)/i.test(key);}
  });
}

export function readInvestigationScope(hash:string):InvestigationScope{
  const target=tokenize(hash);
  if(!target)return {status:'blocked',problem:'invalid-fragment'};
  const selection:Partial<Record<InvestigationDimension,string>>={};
  for(const token of target.tokens){
    if(!token.dimension)continue;
    const d=token.dimension;
    if(token.key!==investigationKeys[d]||Object.hasOwn(selection,d))return {status:'blocked',problem:'ambiguous-key'};
    let value:unknown;
    try{value=token.rawValue===null?null:decode(token.rawValue);}catch{return {status:'blocked',problem:'invalid-value'};}
    if(!validId(value))return {status:'blocked',problem:'invalid-value'};
    selection[d]=value;
  }
  return Object.keys(selection).length?{status:'selected',selection}:{status:'unfiltered'};
}

// Replace only our selectors. Keep target-local route state, not source-local
// search, evidence readers, map state, unknown tokens or external URL parameters.
export function writeInvestigationScope(href:string,selection:InvestigationSelection):string|null{
  const target=tokenize(href);
  if(!target||Object.keys(selection).some(k=>!dimensions.includes(k as InvestigationDimension)))return null;
  const params=target.tokens.filter(t=>!t.dimension).map(t=>t.raw);
  for(const d of dimensions){
    if(!Object.hasOwn(selection,d))continue;
    const id=selection[d];
    if(!validId(id))return null;
    params.push(investigationKeys[d]+'='+encodeURIComponent(id));
  }
  return target.path+(params.length?'?'+params.join('&'):'');
}
export const resetInvestigationScope=(href:string)=>writeInvestigationScope(href,{});
export function preserveInvestigationScope(source:string,target:string):string|null{
  const scope=readInvestigationScope(source);
  if(scope.status==='blocked')return null;
  return writeInvestigationScope(target,scope.status==='selected'?scope.selection:{});
}

type Grain='graphNodeIds'|'canonicalClaimIds'|'indexedObservationIds'|'historicalObservationIds';
const grains:readonly Grain[]=['graphNodeIds','canonicalClaimIds','indexedObservationIds','historicalObservationIds'];
const emptyIDs=()=>({graphNodeIds:new Set<string>(),canonicalClaimIds:new Set<string>(),indexedObservationIds:new Set<string>(),historicalObservationIds:new Set<string>()});
type WritableIDs=ReturnType<typeof emptyIDs>;
export type InvestigationIDs=Readonly<Record<Grain,ReadonlySet<string>>>;
type Basis='documented-group-role'|'as-filed-party'|'exact-product-360-record'|'indexed-accessory-reference'|'indexed-material-observation'|'reviewed-historical-family'|'reviewed-historical-observation';
export type InvestigationOption={id:string;label:string;basis:Basis;note:string};
export type InvestigationIndex={
  options:Readonly<Record<InvestigationDimension,readonly InvestigationOption[]>>;
  byId:Readonly<Record<InvestigationDimension,ReadonlyMap<string,Readonly<{option:InvestigationOption;ids:InvestigationIDs}>>>>;
};
const productNodes:ReadonlySet<NodeKind>=new Set(['catalogue-ref','reported-ref','listing-ref','application','device-id','international-register','listing','historical-review']);
// Never include a refusal at the next FEI hop, or an unrelated product at that FEI.
const productEdges:ReadonlySet<LinkKind>=new Set(['ref-edition','ref-document','ref-role','ref-indexed-material','di-reported-ref','listing-application-primary-code','listing-application-subsequent-code','listing-reported-ref']);
const enc=encodeURIComponent;
const contextNote='Records are selected by their exact source identifiers, not inferred commercial SKU equivalence or legal applicability.';

export function buildInvestigationIndex(release:Release,graph:Product360Graph):InvestigationIndex{
  const options:Record<InvestigationDimension,Map<string,{option:InvestigationOption;ids:WritableIDs}>>={company:new Map(),product:new Map(),material:new Map()};
  const admitted=new Map(release.claims.map(c=>[c.id,c]));
  const claimFromHref=(href:string|null)=>{
    if(!href?.startsWith('#/')||!href.includes('?'))return;
    const ids=new URLSearchParams(href.slice(href.indexOf('?')+1)).getAll('record');
    return ids.length===1&&admitted.has(ids[0])?ids[0]:undefined;
  };
  const canonicalByNode=new Map<string,string>();
  for(const n of graph.nodes.values()){
    const claim=n.id.startsWith('claim:')&&admitted.has(n.id.slice(6))?n.id.slice(6):claimFromHref(n.href);
    if(claim)canonicalByNode.set(n.id,claim);
  }
  const add=(d:InvestigationDimension,id:string,label:string,basis:Basis,note:string)=>{
    let result=options[d].get(id);
    if(!result){result={option:{id,label,basis,note},ids:emptyIDs()};options[d].set(id,result);}
    return result.ids;
  };
  const addGraph=(ids:WritableIDs,node:EvidenceNode)=>{
    ids.graphNodeIds.add(node.id);
    const claim=canonicalByNode.get(node.id);
    if(claim)ids.canonicalClaimIds.add(claim);
    if(node.kind==='material'&&node.id.startsWith('material:'))ids.indexedObservationIds.add(node.id.slice('material:'.length));
    if(node.kind==='historical-material'&&node.id.startsWith('historical-material:'))ids.historicalObservationIds.add(node.id.slice('historical-material:'.length));
  };
  const addDirect=(ids:WritableIDs,node:EvidenceNode,kinds:ReadonlySet<LinkKind>)=>{
    for(const edge of graph.adjacency.get(node.id)??[]){
      if(!kinds.has(edge.kind))continue;
      const other=graph.nodes.get(edge.from===node.id?edge.to:edge.from);
      if(other)addGraph(ids,other);
    }
  };
  // Reuse the exact typed historical evidence path without sibling bleed.
  const byObservation=new Map<string,(typeof reagentRows)[number]>(reagentRows.map(row=>[row.id,row]));
  const addHistoricalObservation=(ids:WritableIDs,rowId:string)=>{
    const row=byObservation.get(rowId);
    const observation=graph.nodes.get('historical-material:'+rowId);
    if(!row||observation?.kind!=='historical-material')return;
    const review=graph.nodes.get('historical-review:'+row.decision_id);
    if(review?.kind!=='historical-review'||!(graph.adjacency.get(observation.id)??[]).some(e=>
      e.kind==='review-historical-material'&&e.from===review.id&&e.to===observation.id))return;
    addGraph(ids,observation);addGraph(ids,review);
    addDirect(ids,review,new Set<LinkKind>(['application-reviewed-document']));
  };
  const addHistoricalReview=(ids:WritableIDs,review:EvidenceNode)=>{
    if(review.kind!=='historical-review')return;
    addGraph(ids,review);
    for(const edge of graph.adjacency.get(review.id)??[]){
      if(edge.kind!=='review-historical-material'||edge.from!==review.id)continue;
      const observation=graph.nodes.get(edge.to);
      if(observation?.kind==='historical-material')addHistoricalObservation(ids,observation.identifier);
    }
  };
  for(const n of graph.nodes.values()){
    // Literal names are grouped only within a source record class. No alias,
    // ownership, affiliate, co-applicant or filed-establishment join is made.
    if(n.asFiledParty&&n.kind!=='reported-ref'&&n.kind!=='listing-ref'){
      const ids=add('company','filed:'+n.kind+':'+enc(n.asFiledParty),n.asFiledParty+' · '+nodeLabels[n.kind],
        'as-filed-party','Exact name within this record class. This is a source role, not a statement of ownership, affiliation or current status.');
      addGraph(ids,n);
    }
    if(n.anchor&&productNodes.has(n.kind)){
      const ids=add('product',n.id,n.label+' · '+n.identifier+' · '+nodeLabels[n.kind],'exact-product-360-record',contextNote);
      addGraph(ids,n);addDirect(ids,n,productEdges);
      if(n.kind==='historical-review')addHistoricalReview(ids,n);
      if(n.kind==='application'){
        for(const edge of graph.adjacency.get(n.id)??[]){
          if(edge.kind!=='application-reviewed-document'||edge.from!==n.id)continue;
          const review=graph.nodes.get(edge.to);
          if(review?.kind==='historical-review')addHistoricalReview(ids,review);
        }
      }
    }
  }
  for(const claim of release.claims){
    const role=claim.roleProfile;
    if(!role||role.affiliation!=='stago-group'||role.affiliationSubject!==role.actor||!role.affiliationClaimId)continue;
    const affiliation=admitted.get(role.affiliationClaimId);
    if(!affiliation?.corporateProfile||affiliation.topic!=='organization')continue;
    const ids=add('company','documented:'+affiliation.id,role.affiliationSubject+' · documented group role',
      'documented-group-role','Only the cited corporate affiliation and roles explicitly tied to that exact affiliation record.');
    ids.canonicalClaimIds.add(affiliation.id);ids.canonicalClaimIds.add(claim.id);
    const node=graph.nodes.get('claim:'+claim.id);
    if(node&&node.kind==='role')addGraph(ids,node);
  }
  for(const row of materialEvidence(release,{page:'products',q:'',jurisdiction:'VN',record:''})){
    const claimId=claimFromHref(row.detail?.href??null);
    if(!claimId)continue;
    const node=graph.nodes.get('material:'+row.id);
    const ids=add('material','material:'+row.id,row.cells.material+' · '+row.cells.component+' · REF '+row.cells.ref,
      'indexed-material-observation','Exact named part from the document index; current composition, source and applicability are not established.');
    ids.indexedObservationIds.add(row.id);ids.canonicalClaimIds.add(claimId);
    if(node?.kind==='material'){addGraph(ids,node);addDirect(ids,node,new Set<LinkKind>(['ref-indexed-material']));}
    else{
      // A labelled accessory without a reviewed graph connection stays in
      // this exact document record, not silently merged by a REF string.
      const accessory=add('product','indexed-accessory:'+claimId,row.cells.product+' · REF '+row.cells.ref+' · indexed',
        'indexed-accessory-reference','Exact indexed accessory document; not an independently matched catalogue or UDI dossier.');
      accessory.indexedObservationIds.add(row.id);accessory.canonicalClaimIds.add(claimId);
    }
  }
  for(const row of reagentRows){
    const family=add('product','historical-family:'+row.decision_id+':'+enc(row.product_family),
      row.product_family+' · '+row.decision_id+' · historical family','reviewed-historical-family',
      'A source-named historical family linked only to its reviewed historical observations, not a current REF, UDI or formulation.');
    family.historicalObservationIds.add(row.id);addHistoricalObservation(family,row.id);
    const observation=add('material','historical-observation:'+row.id,row.material_name+' · '+reagentRoles[row.association_role]+' · '+row.product_family,
      'reviewed-historical-observation','Exact reviewed FDA source observation. Role is recorded as stated, not projected to current products or legal applicability.');
    observation.historicalObservationIds.add(row.id);addHistoricalObservation(observation,row.id);
  }
  return {byId:options,options:{company:sorted('company'),product:sorted('product'),material:sorted('material')}};
  function sorted(d:InvestigationDimension){return [...options[d].values()].map(x=>x.option)
    .sort((a,b)=>a.label.localeCompare(b.label,'en')||a.id.localeCompare(b.id,'en'));}
}

export type ResolvedInvestigationScope=
  | Extract<InvestigationScope,{status:'unfiltered'|'blocked'}>
  | {status:'selected';selection:InvestigationSelection;options:Readonly<Partial<Record<InvestigationDimension,InvestigationOption>>>;ids:InvestigationIDs;noMatches:boolean};

export function resolveInvestigationScope(index:InvestigationIndex,scope:InvestigationScope):ResolvedInvestigationScope{
  if(scope.status!=='selected')return scope;
  const selected:Partial<Record<InvestigationDimension,InvestigationOption>>={};
  const inputs:InvestigationIDs[]=[];
  if(!Object.keys(scope.selection).length||Object.keys(scope.selection).some(k=>!dimensions.includes(k as InvestigationDimension)))
    return {status:'blocked',problem:'invalid-value'};
  for(const d of dimensions){
    if(!Object.hasOwn(scope.selection,d))continue;
    const id=scope.selection[d];
    const entry=id?index.byId[d].get(id):undefined;
    if(!entry)return {status:'blocked',problem:'unknown-selection'};
    selected[d]=entry.option;inputs.push(entry.ids);
  }
  const ids=emptyIDs();
  for(const grain of grains)for(const id of inputs[0][grain])if(inputs.every(input=>input[grain].has(id)))ids[grain].add(id);
  // Source documents and application nodes can be shared by different
  // families. A combined product/material investigation needs the actual
  // selected observation, not merely an overlapping supporting source.
  if(selected.product&&selected.material){
    const grain=selected.material.basis==='reviewed-historical-observation'?'historicalObservationIds':'indexedObservationIds';
    if(!ids[grain].size)return {status:'selected',selection:scope.selection,options:selected,ids:emptyIDs(),noMatches:true};
  }
  return {status:'selected',selection:scope.selection,options:selected,ids,noMatches:grains.every(grain=>!ids[grain].size)};
}

// Consumers can compose existing issuer, geography, and search views *after*
// these exact projections; resetting an invalid selection is an explicit action.
export function filterInvestigationRows<T>(rows:readonly T[],getId:(row:T)=>string,grain:Grain,scope:ResolvedInvestigationScope):readonly T[]{
  if(scope.status==='unfiltered')return rows;
  return scope.status==='blocked'?[]:rows.filter(row=>scope.ids[grain].has(getId(row)));
}

export function projectInvestigationGraph(graph:Product360Graph,scope:ResolvedInvestigationScope):Product360Graph{
  if(scope.status==='unfiltered')return graph;
  const nodes=new Map<string,EvidenceNode>();
  for(const node of filterInvestigationRows([...graph.nodes.values()],n=>n.id,'graphNodeIds',scope))nodes.set(node.id,node);
  const edges=graph.edges.filter(e=>nodes.has(e.from)&&nodes.has(e.to));
  const adjacency:Product360Graph['adjacency']=new Map();
  for(const e of edges)for(const end of [e.from,e.to]){
    const list=adjacency.get(end);
    if(list)list.push(e);else adjacency.set(end,[e]);
  }
  return {nodes,edges,adjacency};
}
