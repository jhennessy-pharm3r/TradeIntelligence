import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateRelease,parseRoute,selectClaims} from '../src/model.ts';
import {getDashboardScope} from '../src/enterprise-dashboard.ts';

const release=validateRelease(JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url))));
const scope=(hash)=>{const route=parseRoute(hash);return getDashboardScope(release,route,selectClaims(release,route))};
const values=(scope)=>Object.fromEntries(scope.metrics.map(({id,value})=>[id,value]));

test('scoped dashboard distributions sum to canonical evidence, with unrelated grains separate',()=>{
  const overview=scope('#/overview');
  assert.deepEqual(overview.chart.rows.map(x=>x.count),[22,92,2,0,0,6]);
  assert.equal(overview.chart.rows.reduce((sum,r)=>sum+r.count,0),122);
  assert.deepEqual(values(overview),{'overview-docs':122,'overview-sources':50,'overview-refusals':2});
  const org=scope('#/organization');assert.equal(org.chart.rows.reduce((sum,r)=>sum+r.count,0),22);
  const product=scope('#/products');
  assert.deepEqual(product.chart.rows.map(x=>x.count),[57,11,8,1,12,3]);
  assert.equal(values(product)['products-materials'],null);
  const library=scope('#/evidence');assert.deepEqual(library.chart.rows.map(x=>x.count),[37,6,7]);
  assert.equal(values(library)['evidence-sources'],50);
});

test('unknown, scoped zero, and fixed upstream context never substitute for one another',()=>{
  const trade=scope('#/trade');
  assert.deepEqual(trade.chart.rows.map(x=>[x.label,x.count]),[['2012',1],['2026',1]]);
  assert.deepEqual(values(trade),{'trade-refusals':2,'trade-receipts':128,'trade-volumes':null});
  const absent=scope('#/trade?q=not-found');
  assert.equal(absent.chart.rows.length,0);
  assert.deepEqual(values(absent),{'trade-refusals':0,'trade-receipts':128,'trade-volumes':null});
  assert.deepEqual(values(scope('#/partners')),{'partner-verified':null,'partner-claims':0,'partner-held':6});
  assert.equal(values(scope('#/partners?q=unknown'))['partner-held'],null);
  assert.deepEqual(values(scope('#/regulation')),{'regulation-published':0,'regulation-company':null,'regulation-reference':4});
});

test('chart returns only when an existing evidence route actually owns the cohort',()=>{
  const filtered=scope('#/overview?q=Stago&country=US');
  const match=filtered.chart.rows.find(r=>r.id==='organization');
  assert.match(match.href,/^#\/organization\?q=Stago&country=US$/);
  const target=parseRoute(match.href);
  assert.equal(selectClaims(release,target).length,match.count);
});

test('atlas geography is distinct from exact canonical jurisdiction and never leaked to unrelated routes',async()=>{
  const {dashboardGeography,dashboardRouteHref,atlasIsAvailable}=await import('../src/dashboard-route.ts');
  const scoped='#/trade?q=Stago&country=US&geo=DE';
  const {parseRoute,routeHref}=await import('../src/model.ts');
  const route=parseRoute(scoped);
  assert.equal(route.jurisdiction,'US');
  assert.equal(dashboardGeography(scoped),'DE');
  assert.equal(dashboardRouteHref({...route,page:'organization'},'DE'),'#/organization?q=Stago&country=US&geo=DE');
  assert.equal(dashboardRouteHref({...route,page:'products'},'DE'),'#/products?q=Stago&country=US');
  assert.equal(atlasIsAvailable('evidence'),false);
  assert.equal(dashboardGeography('#/evidence?geo=US'),'');
  assert.equal(dashboardGeography('#/trade?geo=US&geo=DE'),'');
  assert.equal(dashboardGeography('#/trade?geo=unknown'),'');
  assert.equal(dashboardRouteHref(route,''),routeHref(route));
});

test('six executive business indicators are scoped and distinguish measured counts from unknown',()=>{
  const all=scope('#/overview').decisionMetrics;
  assert.deepEqual(all.map(m=>[m.topic,m.value,m.status??null]),[
    ['organization',7,null],['products',30,null],['trade',13239,null],
    ['partners',null,'Not verified'],['regulation',null,'Not assessed'],['evidence',50,null],
  ]);
  assert.match(all.find(m=>m.topic==='trade').note,/2 published FDA refusal lines are separate/);
  assert.equal(all.find(m=>m.topic==='trade').unit,'FEI-selected FDA line observations');
  assert.match(all.find(m=>m.topic==='trade').note,/128\/131 publisher months with receipts/);
  assert.match(all.find(m=>m.topic==='trade').note,/Company shipments, ownership and refusal rates not measured/);
  assert.equal(scope('#/trade').metrics.find(m=>m.id==='trade-receipts').unit,'of 131 currently listed');
  const refusal=scope('#/overview?q=3009022753&country=US').decisionMetrics;
  assert.deepEqual(refusal.map(x=>x.value),[0,0,null,null,null,1]);
  assert.match(refusal.find(m=>m.topic==='trade').note,/1 published FDA refusal line/);
  assert.ok(refusal.every(m=>m.href.includes('?q=3009022753&country=US')));
});

test('same-page global controls preserve analytical namespaced selections but reset table pagination',async()=>{
  const {dashboardScopeHref}=await import('../src/dashboard-route.ts');
  const before='#/trade?geo=US&at-atlas-layer=refusal-jurisdiction&at-atlas-search=Tcoag&at-trade-fda-refusals-page=2&at-trade-fda-refusals-search=Tcoag';
  const route=parseRoute(before);
  assert.equal(dashboardScopeHref({...route,jurisdiction:'US'},before),
    '#/trade?country=US&geo=US&at-atlas-layer=refusal-jurisdiction&at-atlas-search=Tcoag&at-trade-fda-refusals-search=Tcoag');
  assert.equal(dashboardScopeHref({...route,page:'products'},before),'#/products');
  const evidence=scope('#/evidence');
  assert.equal(evidence.metrics.find(x=>x.id==='evidence-sources').href,'#/evidence?at-view=sources');
  assert.match(evidence.metrics.find(x=>x.id==='evidence-originals').href,/at-evidence-sources-f-source_class=%22Original\+bytes\+verified%22/);
  assert.equal(scope('#/partners').metrics.find(x=>x.id==='partner-held').href,'#/evidence?at-view=held');
});
