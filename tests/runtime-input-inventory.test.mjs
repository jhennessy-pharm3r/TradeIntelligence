import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRuntimeInventory} from '../scripts/runtime-input-inventory.mjs';

test('C00 accounts for tracked data inputs, 19 route roots, and generated public projections',()=>{
  const r=buildRuntimeInventory();
  assert.equal(r.counts.routeVariants,19);
  assert.equal(r.publicProjections.length,1);
  assert.equal(r.retiredPublicProjections.length,5);
  assert.equal(r.publicProjections[0].path,'public/data/release.json');
  for(const path of ['src/market/MarketIntelligence.tsx','src/market/MarketRegistry.tsx','src/market/MarketSourceArchiveNote.tsx','src/market/TariffCatalogue.tsx','src/TradeReference.tsx','src/market/tariff-reference-data.json','lanes/k/usitc-reference.json.gz','src/Ft900MarketContext.tsx','src/ft900-jan-sep-2025.runtime.json','src/ft900-q4-2025.runtime.json','lanes/k-i-ft900-2026-vintage-cohort/runtime.json','src/analytics/EurostatEquipmentContext.tsx','src/analytics/eurostat-equipment.runtime.json','src/analytics/CimtEquipmentContext.tsx','src/analytics/cimt-equipment.runtime.json'])assert.ok(!r.runtimeReachable.includes(path),path+' is offline research only');
  assert.ok(r.publicProjections.every(x=>x.producerTracked&&x.consumerFilesTracked));
  assert.ok(r.runtimeReachable.includes('src/main.tsx'));
  assert.ok(r.runtimeReachable.includes('src/stago-history/runtime.json'));
  assert.ok(r.runtimeReachable.includes('lanes/g-publisher-archive-inventory/receipt.json'));
  assert.ok(r.inputs.some(x=>x.path==='src/stago-history/runtime.json'&&x.directConsumers.includes('src/stago-history/model.ts')&&x.candidateRouteConsumers.includes('#/trade')));
  assert.equal(new Set(r.inputs.map(x=>x.path)).size,r.inputs.length);
  assert.ok(r.inputs.every(x=>/^[a-f0-9]{64}$/.test(x.sha256)&&x.bytes>=0&&x.disposition));
  assert.ok(r.counts.trackedInputs>r.counts.staticRuntimeInputs);
  for(const path of ['lanes/b-material-ordinary-packaging/receipt.json','src/public-material-receipt.ts','src/material-assessment/material-assessment.ts']){
    assert.ok(!r.runtimeReachable.includes(path),path+' is offline research only');
  }
  assert.deepEqual(r.unresolved.filter(x=>x.reachableFromMain&&x.kind!=='asset-url'),[]);
  console.log('C00 RUNTIME INPUT INVENTORY '+JSON.stringify(r.counts));
});
