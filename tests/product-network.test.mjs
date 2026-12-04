import {test} from 'node:test';
import assert from 'node:assert/strict';
import release from '../public/data/release.json' with {type:'json'};
import {buildProduct360} from '../src/product-360.ts';
import {networkScope,networkNeighbors,dossierHref,relationshipMeaning,nodeGroup} from '../src/product-network.ts';

test('client network is a projection of admitted Product 360 nodes and edges',()=>{
  const graph=buildProduct360(release);
  const s=networkScope(graph,{q:'',jurisdiction:''});
  assert.equal(s.nodes.length,graph.nodes.size);
  assert.equal(s.edges.length,graph.edges.length);
  assert.equal([...s.buckets.values()].reduce((n,rows)=>n+rows.length,0),s.nodes.length);
  assert.equal(s.connections.reduce((n,e)=>n+e.count,0),s.edges.length);
  for(const e of s.edges){
    assert(relationshipMeaning[e.kind]?.every(Boolean));
    assert(networkNeighbors(s,e.from).some(x=>x.node.id===e.to&&x.edge===e));
    assert(networkNeighbors(s,e.to).some(x=>x.node.id===e.from&&x.edge===e));
  }
  assert(!s.nodes.some(n=>n.id==='listing:registration-index-0301'||n.id==='listing:registration-index-0369'));
});

test('source jurisdiction, search and exact dossier navigation retain evidence boundaries',()=>{
  const g=buildProduct360(release);
  const vn=networkScope(g,{q:'00801',jurisdiction:'VN'});
  assert(vn.nodes.some(n=>n.kind==='catalogue-ref'&&n.identifier==='00801'));
  assert(vn.nodes.every(n=>n.jurisdiction==='VN'||n.kind==='catalogue-ref'));
  assert(!vn.nodes.some(n=>n.kind==='application'||n.kind==='device-id'));
  const ref=vn.nodes.find(n=>n.kind==='catalogue-ref');
  assert.equal(dossierHref(ref,{jurisdiction:'VN'}),'#/products?q=00801&country=VN');
  const app=networkScope(g,{q:'K000528',jurisdiction:'US'});
  assert(app.nodes.some(n=>n.identifier==='K000528'));
  assert(app.nodes.some(n=>n.identifier==='registration-index-0313'));
  assert(!app.edges.some(e=>e.kind==='fei-reported-refusal'));
  assert.equal(networkScope(g,{q:'__not_a_real_record__',jurisdiction:''}).nodes.length,0);
  assert.equal(networkScope(g,{q:'K000528',jurisdiction:'CA'}).nodes.length,0);
  assert.equal(nodeGroup['listing-ref'],'catalogue');
});
