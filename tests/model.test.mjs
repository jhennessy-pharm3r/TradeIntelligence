import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseRoute,routeHref,selectClaims,validateRelease} from '../src/model.ts';
const load=()=>JSON.parse(readFileSync('public/data/release.json','utf8'));
test('integrated release retains the reconciled and source-backed FDA decision',()=>{
  const r=validateRelease(load());
  assert.equal(r.claims[0].originalId,'K852848');
  assert.equal(r.claims[0].date,'1985-10-10');
  assert.equal(r.sources.find(s=>s.id===r.claims[0].sourceId).publisher,'US Food and Drug Administration');
  assert.match(r.claims[0].limit,/does not establish.*shipment/);
});
test('fail closed on missing evidence, unsafe source URL, inconsistent counts or impossible dates',()=>{
  for(const corrupt of [
    r=>r.claims[0].sourceId='unverified',
    r=>r.sources[0].url='javascript:alert(1)',
    r=>r.sources[0].url='https://other.example@www.accessdata.fda.gov',
    r=>r.sources[0].url='https://unsupported.example/record',
    r=>r.sources[0].contact_name='unexpected',
    r=>r.receipt.published++,
    r=>r.tradeCoverage.shipmentRowsInRelease++,
    r=>r.tradeCoverage.refusalGroupsReplayed++,
    r=>r.tradeCoverage.scopedRefusalReport.identities[0].fei='1111111111',
    r=>r.tradeCoverage.scopedRefusalReport.reconciled--,
    r=>r.tradeCoverage.scopedRefusalReport.identities[0].country='IE',
    r=>r.tradeCoverage.scopedRefusalReport.exactMatches++,
    r=>r.claims[0].date='1985-02-30',
    r=>r.coverage[0].status='not_assessed',
    r=>r.claims.push(r.claims[0]),
  ]) {const r=load();corrupt(r);assert.throws(()=>validateRelease(r));}
});
test('search, jurisdiction and route are intersected; unsupported pages preserve safe filters',()=>{
  const r=validateRelease(load());
  assert.equal(selectClaims(r,parseRoute('#/products?q=american+bioproducts&country=US')).length,1);
  assert.equal(selectClaims(r,parseRoute('#/trade?q=american&country=US')).length,0);
  assert.equal(selectClaims(r,parseRoute('#/evidence?q=american&country=CA')).length,0);
  const product = selectClaims(r,parseRoute('#/products?q=00801'));
  const partners = selectClaims(r,parseRoute('#/partners?q=00801'));
  assert.equal(product.length,1);
  assert.equal(product[0].jurisdiction,null);
  assert.equal(partners.length,2);
  assert.ok(partners.every(x=>x.relatedKey==='00801'&&x.jurisdiction==='VN'));
  assert.equal(selectClaims(r,parseRoute('#/trade?q=00801')).length,0);
  assert.equal(r.claims.find(x=>x.id==='partner-stago-distributes-aggregometer').relatedKey,'');
  assert.deepEqual(parseRoute('#/bogus?q=K852848&country=invalid&record=%20'),{page:'overview',q:'K852848',jurisdiction:'',record:''});
});
test('refusal lines and receipt coverage are not shipment data',()=>{
  const r=validateRelease(load()); const rows=selectClaims(r,parseRoute('#/trade'));
  assert.equal(rows.length,2); assert.ok(rows.every(x=>x.grain==='FDA refusal line'&&x.relatedKey===''));
  assert.equal(r.tradeCoverage.shipmentMonthsWithUpstreamReceipts,67);
  assert.equal(r.tradeCoverage.shipmentRowsInRelease,0);
  assert.deepEqual(r.tradeCoverage.refusalMissing,['2014-2018','2019-2023']);
  const g=r.tradeCoverage.scopedRefusalReport;
  assert.equal(g.attempted,240); assert.equal(g.reconciled,240); assert.equal(g.linesScreened,4014);
  assert.deepEqual(g.identities.map(i=>i.fei),['3003565434','3009022753']);
});
test('shareable state round-trips punctuation and explicit record selection',()=>{
  const r={page:'products',q:'ABC & Co. #1',jurisdiction:'US',record:'fda-k852848-decision'};
  assert.deepEqual(parseRoute(routeHref(r)),r);
});
