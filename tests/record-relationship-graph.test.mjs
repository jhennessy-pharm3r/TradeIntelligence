import {test} from 'node:test';import assert from 'node:assert/strict';
import release from '../public/data/release.json' with {type:'json'};
import {buildProduct360} from '../src/product-360.ts';
import {networkScope,networkNeighbors} from '../src/product-network.ts';
import {recordRelationshipPage,relationshipPageSize} from '../src/record-relationship-graph.ts';

test('record graph pages contain exactly direct typed scoped edges, in both directions',()=>{
 const graph=buildProduct360(release);const scope=networkScope(graph,{q:'',jurisdiction:''});
 for(const n of scope.nodes){
   const expected=networkNeighbors(scope,n.id);
   const first=recordRelationshipPage(scope,n.id,'',0);
   assert.equal(first.directCount,expected.length);
   const actual=Array.from({length:first.pages},(_,i)=>recordRelationshipPage(scope,n.id,'',i).edges).flat();
   assert.equal(actual.length,expected.length);
   assert(actual.every(x=>expected.some(y=>y.edge===x.edge&&y.node===x.node)));
   assert.equal(new Set(actual.map(x=>x.edge)).size,actual.length);
   assert(first.edges.length<=relationshipPageSize);
   for(const kind of first.kinds){const a=recordRelationshipPage(scope,n.id,kind,0);assert.equal(a.filteredCount,expected.filter(x=>x.edge.kind===kind).length);assert(a.edges.every(x=>x.edge.kind===kind));}
 }
});
test('scope never expands from unknown record and DSRV/Tcoag references remain separate',()=>{
 const g=buildProduct360(release);
 const ca=networkScope(g,{q:'00973',jurisdiction:'CA'});
 assert.equal(recordRelationshipPage(ca,'listing-ref:3004737529:00973','',0).directCount,0);
 const us=networkScope(g,{q:'00973',jurisdiction:'US'});
 for(const [fei,id] of [['3004737529','registration-index-0332'],['3008386529','registration-index-0347']]){
  const a=recordRelationshipPage(us,'listing-ref:'+fei+':00973','',0);
  assert.equal(a.directCount,1);assert.equal(a.edges[0].node.identifier,id);assert.equal(a.edges[0].edge.kind,'listing-reported-ref');
 }
 const full=networkScope(g,{q:'',jurisdiction:'US'});const busiest=full.nodes.map(n=>[n.id,networkNeighbors(full,n.id).length]).sort((a,b)=>b[1]-a[1])[0];
 assert(busiest[1]>relationshipPageSize);const first=recordRelationshipPage(full,busiest[0],'',-1);assert.equal(first.page,0);assert.equal(recordRelationshipPage(full,busiest[0],'',9999).page,first.pages-1);
});
