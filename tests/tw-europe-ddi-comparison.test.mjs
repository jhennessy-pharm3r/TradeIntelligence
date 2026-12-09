import test from 'node:test';
import assert from 'node:assert/strict';
import comp from '../src/tw-europe-ddi-comparison.json' with {type:'json'};
import receipt from '../lanes/tw-ddi-plus-import-notices-20261208/receipt.json' with {type:'json'};

test('European appendix is a single manufacturer notice; only the 2026 Taiwan lot pair overlaps',()=>{
  const tw=receipt.sources.find(x=>x.notice==='50785'),old=receipt.sources.find(x=>x.notice==='49657');
  assert.equal(comp.ref,receipt.product_ref);
  assert.equal(comp.udiDi,receipt.udi_di);
  assert.equal(comp.manufacturerReference,'RC-25-0050');
  assert.equal(comp.lots.length,9);
  assert.equal(new Set(comp.lots.map(x=>x.lot)).size,9);
  assert.deepEqual(comp.lots.filter(x=>x.listedInTaiwan2026).map(x=>x.lot),tw.lots);
  assert.deepEqual(comp.lots.filter(x=>old.lots.includes(x.lot)),[]);
  assert.deepEqual(comp.sources.map(s=>[s.country,s.page]),[['Switzerland',3],['Denmark',3]]);
  assert.ok(!('affectedUnits' in comp));
  assert.equal(comp.brazil.broadLetterAppendixLots,9);
  assert.equal(comp.brazil.registration,'80102511286');
  assert.deepEqual(comp.brazil.attachmentLots,['272627','272742','273170']);
  assert.deepEqual(comp.brazil.sharedTaiwanLots,['272742']);
  assert.equal(comp.brazil.reportedRegions.length,14);
});
