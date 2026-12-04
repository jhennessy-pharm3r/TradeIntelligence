import {test} from 'node:test';
import assert from 'node:assert/strict';
import published from '../public/data/release.json' with {type:'json'};
import {validateRelease} from '../src/model.ts';
import {buildProduct360} from '../src/product-360.ts';
import {networkScope} from '../src/product-network.ts';
import {buildInvestigationIndex,readInvestigationScope,writeInvestigationScope,preserveInvestigationScope,resetInvestigationScope,resolveInvestigationScope,projectInvestigationGraph,filterInvestigationRows} from '../src/stago-investigation-scope.ts';

const release=validateRelease(published),graph=buildProduct360(release),index=buildInvestigationIndex(release,graph);
const by=(dimension,predicate)=>{
  const values=index.options[dimension].filter(predicate);
  assert.equal(values.length,1);
  return values[0];
};
const resolve=(selection={})=>resolveInvestigationScope(index,readInvestigationScope(writeInvestigationScope('#/products',selection)));

test('exact selectors round trip with unrelated URL state isolated',()=>{
  assert.deepEqual(readInvestigationScope(''),{status:'unfiltered'});
  const selection={company:'filed:listing:Dsrv%2C%20Inc.',product:'catalogue-ref:stago:00801',material:'material:00801-plastic'};
  const hash=writeInvestigationScope('#/products?q=private+draft&country=VN&geo=DE&assessment-jurisdiction=EU&at-record=x',selection);
  assert.deepEqual(readInvestigationScope(hash),{status:'selected',selection});
  assert.match(hash,/^#\/products\?q=private\+draft&country=VN&geo=DE&assessment-jurisdiction=EU&at-record=x&stago-company=/);
  const next=preserveInvestigationScope(hash,'#/global-network?country=VN&geo=DE');
  assert.match(next,/^#\/global-network\?country=VN&geo=DE&stago-company=/);
  assert.doesNotMatch(next,/q=|record=|private|assessment-jurisdiction/);
  assert.deepEqual(readInvestigationScope(next),{status:'selected',selection});
  assert.equal(preserveInvestigationScope(hash,'#/material-assessment'),null);
  assert.equal(preserveInvestigationScope(hash,'#/regulatory-sources'),null);
  assert.equal(preserveInvestigationScope(hash,'https://example.com/#/products'),null);
  assert.equal(resetInvestigationScope('#/products?STAGO-company=x&country=CA&stago-company=%&stago-product=y'),'#/products?country=CA');
  assert.equal(writeInvestigationScope('#/products',{jurisdiction:'US'}),null);
});

test('invalid, duplicate, case-variant and unknown filters never render broad data',()=>{
  for(const query of [
    'stago-company=a&stago-company=a','stago-company=a&stago-%63ompany=b','stago-company=a&STAGO-company=a',
    'stago-product','stago-product=','stago-product=abc%20','stago-product=%','stago-material=%00',
    'stago-material=%0a','stago-material=%FF','stago-material=%252','STAGO-PRODUCT=abc','stago-company=a?q=bad',
    'stago-company=a#external','stago-%=a','stago-material='+('a'.repeat(501)),
  ]){
    const hash='#/overview?'+query;
    const parsed=readInvestigationScope(hash);
    assert.equal(parsed.status,'blocked',query);
    assert.equal(preserveInvestigationScope(hash,'#/products'),null);
    const resolved=resolveInvestigationScope(index,parsed);
    assert.equal(projectInvestigationGraph(graph,resolved).nodes.size,0);
    assert.deepEqual(filterInvestigationRows(release.claims,c=>c.id,'canonicalClaimIds',resolved),[]);
  }
  const unknown=resolve({company:'not-admitted'});
  assert.deepEqual(unknown,{status:'blocked',problem:'unknown-selection'});
  assert.equal(projectInvestigationGraph(graph,unknown).nodes.size,0);
  const wrongClass=resolve({company:'catalogue-ref:stago:00801'});
  assert.equal(wrongClass.status,'blocked');
  const absent=resolve();
  assert.equal(absent.status,'unfiltered');
  assert.strictEqual(projectInvestigationGraph(graph,absent),graph);
  assert.strictEqual(filterInvestigationRows(release.claims,c=>c.id,'canonicalClaimIds',absent),release.claims);
});

test('company literal roles and legal affiliation selectors cannot cross-assert evidence',()=>{
  const tcoag=by('company',o=>o.id==='documented:org-tcoag-de');
  const asFiled=by('company',o=>o.id==='filed:role:Tcoag%20Deutschland%20GmbH');
  const source=resolve({company:asFiled.id});
  assert.deepEqual([...source.ids.canonicalClaimIds],['partner-tcoag-makes-00801']);
  const corporate=resolve({company:tcoag.id});
  assert(corporate.ids.canonicalClaimIds.has('org-tcoag-de'));
  assert(corporate.ids.canonicalClaimIds.has('partner-tcoag-makes-00801'));
  assert(!corporate.ids.canonicalClaimIds.has('partner-stago-owns-device-00801'));
  assert(!corporate.ids.canonicalClaimIds.has('partner-sd-makes-58832'));
  const selected=resolve({company:tcoag.id,product:'catalogue-ref:stago:00801'});
  assert.deepEqual([...selected.ids.graphNodeIds],['claim:partner-tcoag-makes-00801']);
  assert.deepEqual([...selected.ids.canonicalClaimIds],['partner-tcoag-makes-00801']);
  assert(projectInvestigationGraph(graph,selected).edges.length===0);
  const mismatch=resolve({company:tcoag.id,product:'catalogue-ref:stago:58832'});
  assert.equal(mismatch.status,'selected');
  assert.equal(mismatch.noMatches,true);
  assert.equal(projectInvestigationGraph(graph,mismatch).nodes.size,0);
});

test('Product 360 scopes preserve exact reference namespaces, direct edge and source jurisdiction',()=>{
  const ref=resolve({product:'catalogue-ref:stago:00801'});
  const p=projectInvestigationGraph(graph,ref);
  assert(p.nodes.has('catalogue-ref:stago:00801'));
  assert(p.nodes.has('material:00801-plastic'));
  assert(!p.nodes.has('filed-fei:3003943960'));
  assert(p.edges.every(edge=>graph.edges.includes(edge)&&[edge.from,edge.to].includes('catalogue-ref:stago:00801')));
  assert(networkScope(p,{q:'00801',jurisdiction:'VN'}).nodes.some(n=>n.id==='material:00801-plastic'));
  assert.equal(networkScope(p,{q:'00801',jurisdiction:'US'}).nodes.length,0);
  const reused=index.options.product.filter(o=>o.id.startsWith('listing-ref:')&&o.id.endsWith(':00973'));
  assert(reused.length>=2);
  for(const choice of reused){
    const scoped=resolve({product:choice.id});
    assert.deepEqual([...scoped.ids.graphNodeIds].filter(n=>n.startsWith('listing-ref:')),[choice.id]);
    assert(![...scoped.ids.graphNodeIds].some(n=>n.startsWith('catalogue-ref:')||n.startsWith('filed-fei:')));
  }
  const standalone=by('product',o=>o.basis==='indexed-accessory-reference'&&o.label.includes('39430'));
  const accessory=resolve({product:standalone.id,material:'material:39430-steel'});
  assert.deepEqual([...accessory.ids.indexedObservationIds],['39430-steel']);
  assert.deepEqual([...accessory.ids.canonicalClaimIds],['product-vn-indexed-insert-39430']);
  assert.equal(accessory.ids.graphNodeIds.size,0);
});

test('historical FDA material roles can intersect only within the exact historical family evidence',()=>{
  const product=by('product',o=>o.basis==='reviewed-historical-family'&&o.label.startsWith('STA Liquid Anti-Xa'));
  const bovine=by('material',o=>o.id==='historical-observation:anti-xa-factor');
  const ufh=by('material',o=>o.id==='historical-observation:anti-xa-ufh');
  assert.match(bovine.label,/Historical documented component/);
  assert.match(ufh.label,/Measured analyte/);
  const resolved=resolve({product:product.id,material:bovine.id});
  assert.deepEqual([...resolved.ids.historicalObservationIds],['anti-xa-factor']);
  const reviewId='historical-review:K111822',appId='application:K111822';
  const baseIds=[reviewId,...(graph.edges.some(e=>e.kind==='application-reviewed-document'&&e.from===appId&&e.to===reviewId)?[appId]:[])];
  assert.deepEqual([...resolved.ids.graphNodeIds].sort(),[...baseIds,'historical-material:anti-xa-factor'].sort());
  const scoped=projectInvestigationGraph(graph,resolved);
  assert(scoped.edges.some(e=>e.kind==='review-historical-material'&&e.from===reviewId&&e.to==='historical-material:anti-xa-factor'));
  assert(!scoped.nodes.has('historical-material:anti-xa-ufh'));
  assert(!scoped.nodes.has('historical-review:K061805'));
  const byReview=resolve({product:reviewId,material:bovine.id});
  assert.deepEqual([...byReview.ids.graphNodeIds].sort(),[...resolved.ids.graphNodeIds].sort());
  assert.deepEqual([...byReview.ids.historicalObservationIds],['anti-xa-factor']);
  if(baseIds.includes(appId)){
    const byApp=resolve({product:appId,material:bovine.id});
    assert.deepEqual([...byApp.ids.graphNodeIds].sort(),[...resolved.ids.graphNodeIds].sort());
    assert.deepEqual([...byApp.ids.historicalObservationIds],['anti-xa-factor']);
  }
  assert.equal(resolved.ids.canonicalClaimIds.size,0);
  assert.equal(resolved.ids.indexedObservationIds.size,0);
  assert.equal(resolve({product:'catalogue-ref:stago:00801',material:bovine.id}).noMatches,true);
  const analyte=resolve({product:product.id,material:ufh.id});
  assert.deepEqual([...analyte.ids.historicalObservationIds],['anti-xa-ufh']);
  assert.deepEqual([...analyte.ids.graphNodeIds].sort(),[...baseIds,'historical-material:anti-xa-ufh'].sort());
  assert(!projectInvestigationGraph(graph,analyte).nodes.has('historical-material:anti-xa-factor'));
});

test('dedicated Network route allows only the exact shared selector namespace',async()=>{
  const {readGlobalNetwork,globalNetworkEntryHref}=await import('../src/global-network-route.ts');
  const source='#/overview?q=00801&country=VN&geo=DE&stago-product=catalogue-ref%3Astago%3A00801&at-focus=internal-detail';
  const href=globalNetworkEntryHref(source);
  assert.equal(href,'#/global-network?q=00801&country=VN&geo=DE&stago-product=catalogue-ref%3Astago%3A00801');
  assert.deepEqual(readGlobalNetwork(href),{status:'valid',route:{page:'overview',q:'00801',jurisdiction:'VN',record:''},
    geography:'DE',investigation:{product:'catalogue-ref:stago:00801'}});
  for(const query of ['STAGO-company=foo','stago-product=foo&stago-product=bar','other=private']) {
    assert.deepEqual(readGlobalNetwork('#/global-network?'+query),{status:'blocked'});
  }
});


test('shared product scope retains all and only exact reviewed subsequent-code endpoints in both directions',()=>{
 const kind='listing-application-subsequent-code';
 const edges=graph.edges.filter(e=>e.kind===kind);
 assert.equal(edges.length,30);
 for(const e of edges){
  const listing=graph.nodes.get(e.from),application=graph.nodes.get(e.to);
  assert(listing&&application&&e.evidence);
  assert.equal(listing.kind,'listing');assert.equal(application.kind,'application');
  for(const node of [listing,application]){
   const selection=resolve({product:node.id});assert.equal(selection.status,'selected');
   const projected=projectInvestigationGraph(graph,selection);
   assert(projected.edges.includes(e));assert(projected.nodes.has(e.from));assert(projected.nodes.has(e.to));
   assert(!projected.edges.some(other=>other.kind===kind&&other.from!==node.id&&other.to!==node.id));
   assert(!projected.nodes.has('filed-fei:3003943960'));
   assert.equal(networkScope(projected,{q:node.identifier,jurisdiction:'CA'}).edges.length,0);
  }
 }
 const application=resolve({product:'application:K061803'});
 assert.equal(projectInvestigationGraph(graph,application).edges.filter(e=>e.kind===kind).length,2);
 const listing=resolve({product:'listing:registration-index-0057'});
 assert.equal(projectInvestigationGraph(graph,listing).edges.filter(e=>e.kind===kind).length,1);
 assert.equal(resolve({product:'listing:registration-index-0057',material:'historical-observation:anti-xa-factor'}).noMatches,true);
});


test('every actual admitted investigation selector round trips and resolves exactly',()=>{
 for(const dimension of ['company','product','material'])for(const option of index.options[dimension]){
   const selection={[dimension]:option.id};
   const hash=writeInvestigationScope('#/products',selection);
   assert(hash,'selector cannot be written: '+option.id);
   assert.deepEqual(readInvestigationScope(hash),{status:'selected',selection});
   assert.equal(resolveInvestigationScope(index,readInvestigationScope(hash)).status,'selected',option.id);
   assert.deepEqual(readInvestigationScope(preserveInvestigationScope(hash,'#/regulation')),{status:'selected',selection});
 }
 for(const id of ['register:canada:63771/240324','register:taiwan:衛署醫器輸字第020970號']){
   assert(index.byId.product.has(id),id);
   assert.equal(resolve({product:id}).status,'selected');
 }
 assert.equal(resolve({product:'register:taiwan:不存在/000'}).status,'blocked');
});


test('product/material scope requires an exact observation, not a shared source or application',()=>{
 const families=index.options.product.filter(o=>o.basis==='reviewed-historical-family');
 const observations=index.options.material.filter(o=>o.basis==='reviewed-historical-observation');
 assert(families.length>1&&observations.length>1);
 let positive=0,negative=0;
 for(const family of families)for(const material of observations){
   const f=index.byId.product.get(family.id).ids.historicalObservationIds;
   const m=index.byId.material.get(material.id).ids.historicalObservationIds;
   const expected=[...f].filter(id=>m.has(id));
   const result=resolve({product:family.id,material:material.id});
   assert.equal(result.status,'selected');
   assert.deepEqual([...result.ids.historicalObservationIds],expected);
   assert.equal(result.noMatches,expected.length===0);
   if(expected.length){positive++;assert(projectInvestigationGraph(graph,result).nodes.size>0);}
   else{negative++;assert.equal(projectInvestigationGraph(graph,result).nodes.size,0);assert.equal(result.ids.canonicalClaimIds.size,0);}
 }
 assert(positive>0&&negative>0);
 const other=by('product',o=>o.basis==='reviewed-historical-family'&&o.label.startsWith('STA Multi Hep Calibrator'));
 const mismatch=resolve({product:other.id,material:'historical-observation:anti-xa-factor'});
 assert.equal(mismatch.noMatches,true);
 assert.equal(projectInvestigationGraph(graph,mismatch).edges.length,0);
});
