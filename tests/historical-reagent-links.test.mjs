import {test} from 'node:test';import assert from 'node:assert/strict';
import release from '../public/data/release.json' with {type:'json'};
import {buildProduct360,selectProduct360} from '../src/product-360.ts';
import {productAnalytics} from '../src/product-analytics.ts';
import {historicalReviewGroups,historicalReviewHref,readHistoricalReagentSelection} from '../src/historical-reagent-links.ts';
import {reagentRows} from '../src/material-assessment/fda-reagent-evidence.ts';
import {parseRoute} from '../src/model.ts';
import {networkScope,networkNeighbors,relationshipMeaning} from '../src/product-network.ts';
test('existing FDA review evidence connects reversibly, without merging identity grains',()=>{
  const graph=buildProduct360(release);
  const groups=historicalReviewGroups();
  assert.equal(groups.length,3);assert.equal(reagentRows.length,17);
  assert.equal([...graph.nodes.values()].filter(n=>n.kind==='historical-review').length,3);
  assert.equal([...graph.nodes.values()].filter(n=>n.kind==='historical-material').length,17);
  const baseline=productAnalytics(release,{page:'products',q:'',jurisdiction:'',record:''}).cohorts.flatMap(c=>c.rows).filter(r=>['decision','supporting-decision','denovo'].includes(r.kind));
  assert.equal(baseline.length,128);
  assert.deepEqual(new Set([...graph.nodes.values()].filter(n=>n.kind==='application').map(n=>n.identifier)),new Set(baseline.map(r=>r.sourceIdentifier)));
  assert.equal([...graph.nodes.values()].filter(n=>n.kind==='material').length,2);
  const scope=networkScope(graph,{q:'',jurisdiction:'US'});
  for(const g of groups){
    const parent='historical-review:'+g.decision;
    const dossier=selectProduct360(graph,{page:'products',q:g.decision,jurisdiction:'US',record:''}).find(x=>x.node.id===parent);
    assert(dossier);
    assert.equal(dossier.related.filter(r=>r.relation==='review-historical-material').length,g.observations.length);
    const admitted=baseline.find(n=>n.sourceIdentifier===g.decision);
    const matches=admitted?.evidenceJurisdiction==='US'&&admitted.eventDate===g.source.decision_date;
    const reviewLinks=dossier.related.filter(r=>r.relation==='application-reviewed-document');
    assert.equal(reviewLinks.length,matches?1:0);
    if(matches){
      assert.equal(reviewLinks[0].node.id,'application:'+g.decision);
      assert(networkNeighbors(scope,'application:'+g.decision).some(x=>x.node.id===parent&&x.edge.kind==='application-reviewed-document'));
    }
    for(const row of g.observations){
      const id='historical-material:'+row.id,n=graph.nodes.get(id);
      assert(n);assert.equal(n.jurisdiction,'US');assert.equal(n.anchor,false);
      const connections=networkNeighbors(scope,id);assert.equal(connections.length,1);
      assert.equal(connections[0].node.id,parent);assert.equal(connections[0].edge.kind,'review-historical-material');
      assert(networkNeighbors(scope,parent).some(x=>x.node.id===id));
      assert(relationshipMeaning[connections[0].edge.kind][1].includes('not an ingredient'));
      const selection=readHistoricalReagentSelection(n.href,parseRoute(n.href));
      assert.equal(selection.status,'valid');assert.equal(selection.selected.id,row.id);
      assert.deepEqual(selection.rows,[row]);
    }
  }
  assert.equal(networkScope(graph,{q:'K111822',jurisdiction:'CA'}).nodes.length,0);
  const selected=networkScope(graph,{q:'russell\'s viper venom',jurisdiction:'US'});
  assert(selected.nodes.some(n=>n.id==='historical-material:drvvt-venom'));
  assert(selected.nodes.some(n=>n.id==='historical-review:K061805'));
});
test('exact reader rejects cross-review, invalid and stale selections',()=>{
  const read=hash=>readHistoricalReagentSelection(hash,parseRoute(hash));
  assert.equal(historicalReviewHref('K061805','anti-xa-factor'),null);
  assert.equal(historicalReviewHref('K999999'),null);
  for(const hash of [
    '#/products?q=K111822&country=US&reagent-evidence=drvvt-venom',
    '#/products?q=K111822&country=US&reagent-evidence=',
    '#/products?q=K111822&country=US&reagent-evidence=anti-xa-factor&reagent-evidence=review',
    '#/products?q=K111822&country=US&country=VN&reagent-evidence=review',
    '#/products?q=K111822&q=K061805&country=US&reagent-evidence=review',
    '#/products?q=K111822&country=CA&reagent-evidence=review',
    '#/products?q=K111822&reagent-evidence=review',
    '#/products?q=K111822&country=US&REAGENT-EVIDENCE=review',
    '#/products?q=K111822&country=US&reagent-evidence=%ZZ',
  ])assert.equal(read(hash)?.status,'blocked',hash);
  const valid=read('#/products?q=K111822&country=US');assert.equal(valid.status,'valid');assert.equal(valid.rows.length,9);
  assert.equal(read('#/products?q=K111822&country=CA'),null);
  assert.equal(read('#/products?q=K000528&country=US'),null);
});
