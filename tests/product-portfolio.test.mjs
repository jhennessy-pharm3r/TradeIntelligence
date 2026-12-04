import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProduct360,selectProduct360} from '../src/product-360.ts';
import {portfolioIndex,productPortfolioHref,searchPortfolio} from '../src/product-portfolio.ts';

const release=JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url),'utf8'));
const graph=buildProduct360(release);
const route={page:'products',q:'',jurisdiction:'',record:''};

test('Tree entries only reuse exact dossier anchors visible in the same jurisdiction',()=>{
  for(const country of ['', 'US','CA','VN','BR','IT','TW','AU']){
    const all=portfolioIndex(graph,country).flatMap(group=>group.entries);
    assert.equal(new Set(all.map(x=>x.node.id)).size,all.length);
    for(const {node,editionLabels} of all){
      assert.ok(selectProduct360(graph,{...route,q:node.identifier,jurisdiction:country}).some(d=>d.node.id===node.id));
      if(node.kind!=='catalogue-ref')assert.deepEqual(editionLabels,[]);
    }
  }
  const same=searchPortfolio(portfolioIndex(graph,'US'),'00973').flatMap(g=>g.entries).filter(e=>e.node.identifier==='00973');
  assert.equal(same.filter(e=>e.node.kind==='listing-ref').length,2);
  assert.ok(!same.some(e=>e.node.kind==='catalogue-ref'));
});

test('Tree search is local and exact links preserve evidence scope without a stale selected row',()=>{
  const groups=portfolioIndex(graph,'US');
  const hemo=searchPortfolio(groups,'HemoSonics DEN180017').flatMap(g=>g.entries);
  assert.ok(hemo.some(e=>e.node.kind==='application'&&e.node.identifier==='DEN180017'));
  assert.ok(!searchPortfolio(portfolioIndex(graph,'CA'),'DEN180017').length);
  assert.equal(productPortfolioHref({...route,jurisdiction:'US'},
    '#/products?country=US&at-products-cohort=denovo&at-products-observation=supporting-denovo%3ADEN180017',
    'K000528'),'#/products?q=K000528&country=US&at-products-cohort=denovo');
});
