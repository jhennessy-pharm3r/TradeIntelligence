import {test} from 'node:test';
import assert from 'node:assert/strict';
import release from '../public/data/release.json' with {type:'json'};
import {buildProduct360,selectProduct360} from '../src/product-360.ts';
import {selectRecoveredApplications} from '../src/stago-application-gap.ts';
const route={page:'products',q:'',jurisdiction:'',record:''};
test('Product 360 preserves distinct source grains and reversible exact relationships',()=>{
 const g=buildProduct360(release);
 const count=kind=>[...g.nodes.values()].filter(n=>n.kind===kind).length;
 assert.equal(count('catalogue-ref'),30);assert.equal(count('catalogue-edition'),57);
 assert.equal(count('application'),128);assert.equal(count('device-id'),18);
 assert.equal(count('listing'),384);assert.equal(count('filed-fei'),7);
 assert.equal(count('material'),4);
 assert(!g.nodes.has('listing:registration-index-0301'));assert(!g.nodes.has('listing:registration-index-0369'));
 assert(!g.nodes.has('application:K895255'));
 assert.equal(new Set(g.edges.map(e=>e.from+'|'+e.kind+'|'+e.to)).size,g.edges.length);
 for(const e of g.edges){assert(g.nodes.has(e.from)&&g.nodes.has(e.to));assert(g.adjacency.get(e.from).includes(e));assert(g.adjacency.get(e.to).includes(e));}
 for(const {row} of selectRecoveredApplications({...route,jurisdiction:'US'})){
   for(const id of row.listingIds)assert(g.edges.some(e=>e.from==='listing:'+id&&e.to==='application:'+row.application&&e.kind==='listing-application-primary-code'));
 }
 assert([...g.nodes.values()].filter(n=>n.kind==='reported-ref').every(n=>!n.id.startsWith('catalogue-ref:')));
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
