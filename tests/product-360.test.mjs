import {test} from 'node:test';
import assert from 'node:assert/strict';
import release from '../public/data/release.json' with {type:'json'};
import {buildProduct360,selectProduct360} from '../src/product-360.ts';
import {productAnalytics} from '../src/product-analytics.ts';
import {selectedFacilityEvidence} from '../src/fda-facility-evidence.ts';
import {parseRoute,routeHref} from '../src/model.ts';
import {selectRecoveredApplications} from '../src/stago-application-gap.ts';
const route={page:'products',q:'',jurisdiction:'',record:''};
test('Product 360 preserves distinct source grains and reversible exact relationships',()=>{
 const g=buildProduct360(release);
 const count=kind=>[...g.nodes.values()].filter(n=>n.kind===kind).length;
 assert.equal(count('catalogue-ref'),19);assert.equal(count('catalogue-edition'),39);
 assert.equal(count('application'),128);assert.equal(count('device-id'),18);
 assert.equal(count('listing'),384);assert.equal(count('filed-fei'),7);
 assert.equal(count('material'),2);
 assert(!g.nodes.has('listing:registration-index-0301'));assert(!g.nodes.has('listing:registration-index-0369'));
 assert(!g.nodes.has('application:K895255'));
 assert.equal(new Set(g.edges.map(e=>e.from+'|'+e.kind+'|'+e.to)).size,g.edges.length);
 for(const e of g.edges){assert(g.nodes.has(e.from)&&g.nodes.has(e.to));assert(g.adjacency.get(e.from).includes(e));assert(g.adjacency.get(e.to).includes(e));}
 for(const {row} of selectRecoveredApplications({...route,jurisdiction:'US'})){
   for(const id of row.listingIds)assert(g.edges.some(e=>e.from==='listing:'+id&&e.to==='application:'+row.application&&e.kind==='listing-application-primary-code'));
 }
 assert([...g.nodes.values()].filter(n=>n.kind==='reported-ref').every(n=>!n.id.startsWith('catalogue-ref:')));
});
test('adjacency matches edge order and shared edge identity without leaking across builds',()=>{
 const g=buildProduct360(release);
 const separate=buildProduct360(release);
 const expected=new Map();
 for(const edge of g.edges){
   for(const id of [edge.from,edge.to]){
     if(!expected.has(id))expected.set(id,[]);
     expected.get(id).push(edge);
   }
 }
 assert.deepEqual([...g.adjacency.keys()],[...expected.keys()]);
 for(const [id,edges] of expected){
   const actual=g.adjacency.get(id);
   assert.equal(actual.length,edges.length);
   assert(edges.every((edge,i)=>edge===actual[i]),id);
   assert.notEqual(actual,separate.adjacency.get(id),id);
 }
 assert(Math.max(...[...expected.values()].map(edges=>edges.length))>100);
});
test('exact application, REF and FEI scopes do not infer cross-market or commercial equivalence',()=>{
 const g=buildProduct360(release);
 const [app]=selectProduct360(g,{...route,q:'K000528',jurisdiction:'US'});
 assert.equal(app.node.asFiledParty,'Sigma Diagnostics, Inc.');
 assert(app.related.some(r=>r.node.identifier==='registration-index-0313'&&r.node.label==='TriniCLOT Lupus Confirm'));
 assert.equal(selectProduct360(g,{...route,q:'K000528',jurisdiction:'CA'}).length,0);
 assert.equal(selectProduct360(g,{...route,q:'K000528',record:'x'}).length,0);
 assert.equal(selectProduct360(g,{...route,q:'K00052'}).length,0);
 const [ref]=selectProduct360(g,{...route,q:'00801',jurisdiction:'VN'});
 assert(ref.related.some(r=>r.relation==='ref-indexed-material'));
 assert(ref.related.every(r=>r.node.jurisdiction==='VN'));
 assert(!ref.related.some(r=>r.node.kind==='application'||r.node.kind==='device-id'));
 const [di]=selectProduct360(g,{...route,q:'03607450000030',jurisdiction:'US'});
 assert(di.related.every(r=>r.relation==='di-reported-ref'));
 const [fei]=selectProduct360(g,{...route,q:'3003565434',jurisdiction:'US'});
 assert(fei.related.some(r=>r.relation==='fei-reported-refusal'));
 assert(!app.related.some(r=>r.relation==='fei-reported-refusal'));
});

test('Catalogue dossiers, edition links and lookup scopes match the existing reviewed Products catalogue only',()=>{
 const g=buildProduct360(release);
 const selected=productAnalytics(release,route).cohorts.find(c=>c.id==='catalogue').rows;
 const ids=new Set(selected.map(row=>row.canonicalClaimId));
 const refs=new Set(selected.map(row=>row.sourceIdentifier));
 assert.equal(refs.size,19);assert.equal(ids.size,39);
 const dossiers=[...g.nodes.values()].filter(n=>n.kind==='catalogue-ref');
 assert.deepEqual(new Set(dossiers.map(n=>n.identifier)),refs);
 assert(dossiers.every(n=>n.href===null), 'An exact REF dossier is not its own source document');
 assert.deepEqual(new Set([...g.nodes.values()].filter(n=>n.kind==='catalogue-edition').map(n=>n.id.slice(6))),ids);
 for(const row of selected){
   const node=g.nodes.get('claim:'+row.canonicalClaimId);
   assert.equal(node.href,row.detailHref);
   const visible=selectProduct360(g,{...route,q:row.sourceIdentifier,jurisdiction:row.evidenceJurisdiction??''});
   assert(visible.some(d=>d.related.some(r=>r.node.id===node.id&&r.relation==='ref-edition')));
 }
 const scoped=selectProduct360(g,{...route,q:'00801',jurisdiction:'VN'});
 assert.equal(scoped.length,1);assert.equal(scoped[0].node.href,null);
 assert(!scoped[0].related.some(r=>r.node.kind==='catalogue-edition'));
 for(const related of scoped[0].related)assert.equal(parseRoute(related.node.href).jurisdiction,'VN');
 const excluded=release.claims.filter(c=>c.catalogueScope&&!ids.has(c.id));
 assert.equal(excluded.length,18);
 assert.equal(new Set(excluded.map(c=>c.originalId)).size,11);
 for(const c of excluded){
   assert(!g.nodes.has('claim:'+c.id));
   assert(!g.edges.some(e=>e.from==='catalogue-ref:stago:'+c.originalId||e.to==='claim:'+c.id));
   for(const q of [c.originalId,c.id]){
     for(const jurisdiction of ['',c.jurisdiction??'']){
       assert(!selectProduct360(g,{...route,q,jurisdiction}).some(n=>n.node.kind==='catalogue-ref'));
     }
   }
   assert.deepEqual(selectProduct360(g,{...route,record:c.id}),[]);
 }
});

test('Each FEI opens only its independently selected facility address record; labeler REFs have no circular link',()=>{
 const g=buildProduct360(release), nodes=[...g.nodes.values()];
 for(const node of nodes.filter(n=>n.kind==='filed-fei')){
   const target={page:'organization',jurisdiction:'US',q:'',record:'fda-facility-'+node.identifier};
   assert.equal(node.href,routeHref(target));
   assert.equal(selectedFacilityEvidence(parseRoute(node.href))?.kind,'facility');
   assert.equal(selectedFacilityEvidence(parseRoute(node.href))?.fei,node.identifier);
 }
 const reported=nodes.filter(n=>n.kind==='reported-ref');
 assert.equal(reported.length,3);
 for(const node of reported){
   assert.equal(node.href,null);
   const observed=g.adjacency.get(node.id);
   assert(observed.length>0);
   for(const edge of observed){
     assert.equal(edge.kind,'di-reported-ref');
     const linked=g.nodes.get(edge.from);
     assert.equal(linked.kind,'device-id');
     assert(linked.href);
   }
 }
});


test('listing reference tokens retain exact filing FEI namespaces and never admit held catalogue rows',()=>{
 const g=buildProduct360(release);
 const refs=[...g.nodes.values()].filter(n=>n.kind==='listing-ref');
 assert.equal(refs.length,3);
 assert.deepEqual(refs.map(n=>n.id).sort(),['listing-ref:3004737529:00973','listing-ref:3008386529:00973','listing-ref:3008386529:00975']);
 const two=selectProduct360(g,{...route,q:'00973',jurisdiction:'US'}).filter(d=>d.node.kind==='listing-ref');
 assert.equal(two.length,2);
 for(const d of two){assert.equal(d.node.href,null);assert.equal(d.related.length,1);assert.equal(d.related[0].relation,'listing-reported-ref');assert.equal(d.related[0].node.kind,'listing');assert(g.adjacency.get(d.related[0].node.id).some(e=>e.to===d.node.id));assert(!d.related.some(r=>r.node.kind==='catalogue-edition'));}
 assert(!g.nodes.has('catalogue-ref:stago:00973'));
 assert.equal(selectProduct360(g,{...route,q:'00973',jurisdiction:'CA'}).filter(d=>d.node.kind==='listing-ref').length,0);
 assert.equal(selectProduct360(g,{...route,q:'973',jurisdiction:'US'}).filter(d=>d.node.kind==='listing-ref').length,0);
});
