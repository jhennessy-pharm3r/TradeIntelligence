import {routeHref,type Claim,type Release,type Route} from './model.ts';
import {productAnalytics,type ProductObservation} from './product-analytics.ts';
import {materialEvidence} from './material-evidence.ts';
import {historicalReviewGroups,historicalReviewHref,historicalObservationLabel} from './historical-reagent-links.ts';
import {selectListingDirectory} from './stago-listing-directory.ts';
import {selectFacilityEvidence} from './fda-facility-evidence.ts';
import directory from './stago-listing-directory.runtime.json' with {type:'json'};
import {subsequentCodeEvidence,type SubsequentCodeLinkEvidence} from './stago-subsequent-code-evidence.ts';

export type NodeKind='catalogue-ref'|'catalogue-edition'|'reported-ref'|'listing-ref'|'application'|'device-id'|'international-register'|'listing'|'filed-fei'|'document'|'role'|'material'|'facility-context'|'historical-review'|'historical-material';
export type LinkKind='ref-edition'|'ref-document'|'ref-role'|'ref-indexed-material'|'di-reported-ref'|'listing-application-primary-code'|'listing-application-subsequent-code'|'listing-filed-fei'|'listing-reported-ref'|'fei-reported-refusal'|'review-historical-material'|'application-reviewed-document';
export type EvidenceNode={id:string;kind:NodeKind;identifier:string;label:string;jurisdiction:string|null;href:string|null;locator:string;asFiledParty?:string|null;date?:string|null;anchor:boolean};
export type EvidenceEdge={from:string;to:string;kind:LinkKind;evidence?:SubsequentCodeLinkEvidence};
export type Product360Graph={nodes:Map<string,EvidenceNode>;edges:EvidenceEdge[];adjacency:Map<string,EvidenceEdge[]>};
const route:Route={page:'products',q:'',jurisdiction:'',record:''};
const refId=(v:string)=>'catalogue-ref:stago:'+v;
const scopedRefId=(party:string,v:string)=>'reported-ref:'+encodeURIComponent(party)+':'+encodeURIComponent(v);
const applicationId=(v:string)=>'application:'+v;
const diId=(v:string)=>'device-id:'+v;
const listingId=(v:string)=>'listing:'+v;
const feiId=(v:string)=>'filed-fei:'+v;
const claimHref=(c:Claim)=>routeHref({page:c.topic,q:'',jurisdiction:c.jurisdiction??'',record:c.id});
const originalDirectory=directory.upstream.commit==='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b'&&directory.upstream.sourceDate==='2026-11-30'&&directory.counts.distinctCombinations===386;
const held=new Set(['registration-index-0301','registration-index-0369']);
function observationHref(row:ProductObservation){
  if(row.canonicalClaimId)return row.detailHref;
  const p=new URLSearchParams({country:row.evidenceJurisdiction??'',['at-products-cohort']:row.kind,['at-products-observation']:row.id});
  return '#/products?'+p;
}
function listingHref(id:string,application:string|null){
  const p=new URLSearchParams({country:'US',['at-stago-registration-directory-search']:id});
  if(application)p.set('q',application);
  return '#/products?'+p;
}
export function buildProduct360(release:Release):Product360Graph{
  const nodes=new Map<string,EvidenceNode>();
  const edges:EvidenceEdge[]=[];
  const adjacency=new Map<string,EvidenceEdge[]>();
  const edgeIds=new Set<string>();
  const put=(n:EvidenceNode)=>{if(nodes.has(n.id))throw Error('duplicate Product 360 node: '+n.id);nodes.set(n.id,n);};
  const ensure=(n:EvidenceNode)=>{if(!nodes.has(n.id))put(n);};
  const rememberEdge=(id:string,edge:EvidenceEdge)=>{
    // These arrays belong to this build. Append instead of copying the full
    // neighbor list for each new edge, especially at a shared FDA establishment.
    const neighbors=adjacency.get(id);
    if(neighbors)neighbors.push(edge);else adjacency.set(id,[edge]);
  };
  const link=(from:string,to:string,kind:LinkKind,evidence?:SubsequentCodeLinkEvidence)=>{
    if(from===to||!nodes.has(from)||!nodes.has(to))throw Error('invalid Product 360 edge');
    const key=from+'|'+kind+'|'+to;
    if(edgeIds.has(key))return;
    edgeIds.add(key);
    const e:EvidenceEdge={from,to,kind,...(evidence?{evidence}:{})};edges.push(e);
    rememberEdge(from,e);rememberEdge(to,e);
  };
  const sources=new Map(release.sources.map(s=>[s.id,s]));
  // The existing Products selector owns catalogue admission as well as other product grains.
  const observations=productAnalytics(release,route)?.cohorts.flatMap(c=>c.rows)??[];
  const claims=new Map(release.claims.map(c=>[c.id,c]));
  // Reference groups are named dossier keys; catalogue observations remain edition-specific.
  for(const row of observations){
    if(row.kind!=='catalogue'||!row.canonicalClaimId)continue;
    const c=claims.get(row.canonicalClaimId);
    if(!c?.catalogueScope)continue;
    const id=refId(c.relatedKey);
    ensure({id,kind:'catalogue-ref',identifier:c.relatedKey,label:'Stago catalogue REF '+c.relatedKey,jurisdiction:null,href:null,locator:'Reference dossier; not a verified commercial SKU equivalence',anchor:true});
    const node='claim:'+c.id;
    put({id:node,kind:'catalogue-edition',identifier:c.relatedKey,label:c.catalogueScope.designation+' · '+row.identityContext,jurisdiction:row.evidenceJurisdiction,href:row.detailHref,locator:row.publisher+' · '+row.locator,anchor:false});
    link(id,node,'ref-edition');
  }
  for(const c of release.claims.filter(c=>!!c.relatedKey&&(!!c.roleProfile||!!c.insertScope))){
    const id=refId(c.relatedKey);const s=sources.get(c.sourceId);
    if(!nodes.has(id)||!s)continue;
    const node='claim:'+c.id;
    put({id:node,kind:c.insertScope?'document':'role',identifier:c.originalId,label:c.title,jurisdiction:c.jurisdiction,href:claimHref(c),locator:s.publisher+' · '+c.locator,asFiledParty:c.roleProfile?.actor,date:c.date,anchor:false});
    link(id,node,c.insertScope?'ref-document':'ref-role');
  }
  for(const m of materialEvidence(release,{...route,jurisdiction:'VN'})){
    const id=refId(String(m.cells.ref));if(!nodes.has(id)||!m.detail)continue;
    const key='material:'+m.id;
    put({id:key,kind:'material',identifier:String(m.cells.ref),label:String(m.cells.material)+' · '+String(m.cells.component),jurisdiction:'VN',href:m.detail.href,locator:String(m.cells.locator)+' · indexed source only',anchor:false});
    link(id,key,'ref-indexed-material');
  }
  // Use the existing admitted selector. It owns the regulatory decision / DI /
  // register grains; do not create a second population of the same records.
  const appCodes=new Map<string,string>();
  for(const row of observations){
    if(row.kind==='catalogue')continue;
    const app=['decision','supporting-decision','denovo'].includes(row.kind);
    const di=['primary-di','supporting-di'].includes(row.kind);
    const kind:NodeKind=app?'application':di?'device-id':'international-register';
    const id=app?applicationId(row.sourceIdentifier):di?diId(row.sourceIdentifier):'register:'+row.kind+':'+row.sourceIdentifier;
    put({id,kind,identifier:row.sourceIdentifier,label:row.title,jurisdiction:row.evidenceJurisdiction,href:observationHref(row),locator:row.publisher+' · '+row.locator,asFiledParty:row.asFiledParty,date:row.eventDate,anchor:true});
    if(app&&row.identityContext)appCodes.set(row.sourceIdentifier,row.identityContext);
    if(di&&row.catalogueNumberAsFiled&&row.asFiledParty){
      // The labeler-reported string is not merged with any manufacturer
      // catalogue namespace even when the literal reference happens to match.
      const ref=scopedRefId(row.asFiledParty,row.catalogueNumberAsFiled);
      ensure({id:ref,kind:'reported-ref',identifier:row.catalogueNumberAsFiled,label:row.asFiledParty+' · reported catalogue number',jurisdiction:'US',href:null,locator:'AccessGUDID filed catalogue-number field only',anchor:true});
      link(id,ref,'di-reported-ref');
    }
  }
  // A separately reviewed FDA document is not an admitted application archive
  // decision or current product identity. Only its pinned source observations
  // are attached here, with distinct component/analyte/test-sample roles.
  for(const group of historicalReviewGroups()){
    const source=group.source,id='historical-review:'+group.decision;
    put({id,kind:'historical-review',identifier:group.decision,label:'FDA historical reagent review · '+group.decision,
      jurisdiction:'US',href:historicalReviewHref(group.decision),locator:source.source_publisher+' · independently replayed PDF and page anchors',
      date:source.decision_date,anchor:true});
    const application=nodes.get(applicationId(group.decision));
    if(application?.jurisdiction==='US'&&application.date===source.decision_date)
      link(application.id,id,'application-reviewed-document');
    for(const row of group.observations){
      const target='historical-material:'+row.id;
      put({id:target,kind:'historical-material',identifier:row.id,label:historicalObservationLabel(row),
        jurisdiction:'US',href:historicalReviewHref(group.decision,row.id),locator:row.source_publisher+' · '+row.source_locator,
        date:row.decision_date,anchor:false});
      link(id,target,'review-historical-material');
    }
  }
  if(originalDirectory){
    const reviewed=new Set((selectListingDirectory({...route,jurisdiction:'US'})??[]).map(row=>row.id));
    const facilityRoute:Route={page:'organization',q:'',jurisdiction:'US',record:''};
    const facilities=new Map(selectFacilityEvidence(facilityRoute).filter(row=>row.kind==='facility').map(row=>[row.fei,row.id]));
    for(const l of directory.rows){
      if(held.has(l.id)||!reviewed.has(l.id))continue;
      const id=listingId(l.id),fei=feiId(l.fei);
      const facilityRecord=facilities.get(l.fei);
      put({id,kind:'listing',identifier:l.id,label:l.label,jurisdiction:'US',href:listingHref(l.id,l.application),locator:'FDA registration/listing directory · '+l.id+' · original tuple parity',asFiledParty:l.establishment,anchor:true});
      ensure({id:fei,kind:'filed-fei',identifier:l.fei,label:l.establishment,jurisdiction:'US',href:facilityRecord?routeHref({...facilityRoute,record:facilityRecord}):null,locator:'Reported FDA establishment identifier; not proof of operating site',anchor:true});
      link(id,fei,'listing-filed-fei');
      // A literal parenthetical five-digit token in a reviewed listing label is
      // a reported listing identifier, not an admitted manufacturer catalogue REF.
      // Keep each filing establishment namespace separate, even for 00973.
      for(const match of l.label.matchAll(/\((\d{5})\)/g)){
        const token=match[1],ref='listing-ref:'+l.fei+':'+token;
        ensure({id:ref,kind:'listing-ref',identifier:token,label:l.establishment+' · listed reference token',jurisdiction:'US',href:null,locator:'Exact parenthetical token in reviewed FDA listing label; not independently verified catalogue identity',asFiledParty:l.establishment,anchor:true});
        link(id,ref,'listing-reported-ref');
      }
      if(l.application){
        const app=nodes.get(applicationId(l.application));
        if(app){
          const primary=appCodes.get(l.application);
          if(primary===l.code)link(id,app.id,'listing-application-primary-code');
          else {
            const evidence=subsequentCodeEvidence(l,primary,app.date);
            if(evidence)link(id,app.id,'listing-application-subsequent-code',evidence);
          }
        }
      }
    }
    for(const c of release.claims.filter(c=>c.topic==='trade'&&c.grain==='FDA refusal line')){
      const fei=feiId(c.originalId),s=sources.get(c.sourceId);if(!nodes.has(fei)||!s)continue;
      const id='claim:'+c.id;
      put({id,kind:'facility-context',identifier:c.originalId,label:c.title,jurisdiction:c.jurisdiction,href:claimHref(c),locator:s.publisher+' · '+c.locator,date:c.date,anchor:false});
      link(fei,id,'fei-reported-refusal');
    }
  }
  return {nodes,edges,adjacency};
}
export const linkLabels:Record<LinkKind,string>={
  'ref-edition':'Catalogue edition observation',
  'ref-document':'Indexed document referencing this REF',
  'ref-role':'Source-stated role for this REF',
  'ref-indexed-material':'Indexed material observation',
  'di-reported-ref':'Catalogue number as filed in device record',
  'listing-application-primary-code':'Exact reported application and primary FDA code',
  'listing-application-subsequent-code':'FDA-declared subsequent product code',
  'listing-filed-fei':'Reported registration establishment',
  'listing-reported-ref':'Reference token as written in FDA listing label',
  'fei-reported-refusal':'Refusal evidence at reported FEI (not a product link)',
  'review-historical-material':'Historical FDA review material observation',
  'application-reviewed-document':'Same FDA decision identifier and decision date',
};
export const nodeLabels:Record<NodeKind,string>={
  'catalogue-ref':'Catalogue reference dossier','catalogue-edition':'Catalogue edition','reported-ref':'Labeler-reported REF','listing-ref':'FDA listing reference token',
  'application':'FDA application dossier','device-id':'Device identifier dossier','international-register':'International register record',
  'listing':'FDA listing combination','filed-fei':'Reported establishment dossier','document':'Source document','role':'Documented role',
  'material':'Indexed material','facility-context':'Facility-level context','historical-review':'Historical FDA review dossier','historical-material':'Historical reagent material observation'
};
export function selectProduct360(graph:Product360Graph,route:Route){
  const q=route.q.trim().toLowerCase();
  if(route.page!=='products'||route.record||!q)return [];
  const visible=(n:EvidenceNode)=>!route.jurisdiction||n.jurisdiction===route.jurisdiction;
  return [...graph.nodes.values()].filter(n=>n.anchor&&n.identifier.toLowerCase()===q).flatMap(node=>{
    const related=(graph.adjacency.get(node.id)??[]).flatMap(e=>{
      const target=graph.nodes.get(e.from===node.id?e.to:e.from)!;
      return visible(target)?[{node:target,relation:e.kind,...(e.evidence?{evidence:e.evidence}:{})}]:[];
    });
    if(!visible(node)&&!(node.kind==='catalogue-ref'&&related.length))return [];
    return [{node,related}];
  });
}
