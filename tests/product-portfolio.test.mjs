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

test('historical review browse and search reuse only exact document anchors, separate from ordinary and indexed records',()=>{
  const groups=portfolioIndex(graph,'US');
  const history=groups.find(group=>group.kind==='historical-review');
  assert.equal(history?.label,'Historical FDA reagent reviews');
  assert.deepEqual(history.entries.map(({node})=>node.identifier),['K061805','K111822','K211485']);
  const ordinary=groups.find(group=>group.kind==='application').entries;
  assert.equal(ordinary.length,128);
  assert(ordinary.some(({node})=>node.id==='application:K111822'));
  assert(!ordinary.some(({node})=>node.kind!=='application'));
  assert(!portfolioIndex(graph,'VN').some(group=>group.kind==='historical-review'));
  assert(!portfolioIndex(graph,'CA').some(group=>group.kind==='historical-review'));
  assert.equal(portfolioIndex(graph,'').find(group=>group.kind==='historical-review').entries.length,3);

  const exact=searchPortfolio(groups,'K111822 historical reagent review').flatMap(group=>group.entries);
  assert.deepEqual(exact.map(({node})=>node.id),['historical-review:K111822']);
  const matchedByObservedFamily=searchPortfolio(groups,'liquid anti-xa bovine').flatMap(group=>group.entries);
  assert.deepEqual(matchedByObservedFamily.map(({node})=>node.id),['historical-review:K111822']);
  assert.equal(searchPortfolio(groups,'bovine measured analyte').length,0);
  assert.deepEqual(searchPortfolio(groups,'K111822').flatMap(group=>group.entries).map(({node})=>node.id),
    ['application:K111822','historical-review:K111822']);
  assert(groups.flatMap(group=>group.entries).every(({node})=>node.anchor&&node.kind!=='material'&&node.kind!=='historical-material'));

  const ref=selectProduct360(graph,{...route,q:'00801',jurisdiction:'VN'}).find(({node})=>node.id==='catalogue-ref:stago:00801');
  assert(ref.related.some(({relation,node})=>relation==='ref-indexed-material'&&node.kind==='material'));
  assert(!ref.related.some(({node})=>node.kind==='historical-review'||node.kind==='historical-material'));
  const href=productPortfolioHref({...route,jurisdiction:'US'},
    '#/products?q=K061805&country=US&reagent-evidence=drvvt-venom&at-products-observation=supporting-510k%3AK061805','K111822');
  assert.equal(href,'#/products?q=K111822&country=US');
});
