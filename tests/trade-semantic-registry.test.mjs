import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRuntimeInventory} from '../scripts/runtime-input-inventory.mjs';
import {measure,readRegistry,validateBindings,validateTradeRegistry} from '../scripts/validate-trade-semantic-registry.mjs';

const inventory=buildRuntimeInventory();
const fixture=readRegistry();
const fresh=()=>structuredClone(fixture);
const dataset=(doc,id)=>doc.datasets.find(d=>d.id===id);

test('Trade semantic registry checks 21 tracked projections and 29 actual metrics without network',()=>{
  const r=validateTradeRegistry(fresh(),{inventory});
  assert.deepEqual([r.datasets,r.declaredInputs,r.checkedProjectionDigests,r.generatedPendingLocalBuild,r.checkedMetricReceipts],[14,26,21,5,29]);
  assert.equal(r.metrics['historical.exact_occurrences'],13239);
  assert.equal(r.metrics['canada.cid_national_hs6'],35);
  assert.equal(r.metrics['canada.cid_national_hs10'],37);
  assert.equal(r.metrics['canada.cid_hs6_reported_origin'],61);
  assert.equal(r.metrics['canada.cid_usable_report_cells'],63);
  assert.equal(r.metrics['uk.hmrc_import_listings'],358);
  assert.equal(r.metrics['uk.hmrc_export_listings'],60);
  assert.equal(r.metrics['uk.hmrc_import_months_reviewed'],129);
  assert.equal(r.metrics['uk.hmrc_export_months_reviewed'],129);
  assert.equal(r.metrics['uk.hmrc_partial_archive_months'],1);
  assert.equal(r.metrics['uk.hmrc_exact_month_labels'],392);
  assert.equal(r.metrics['canada.cid_by_country'],19);
  assert.equal(r.metrics['canada.cid_by_city'],0);
  assert.equal(r.metrics['canada.cid_exact_annual_labels'],98);
  assert.equal(r.metrics['canada.cid_missing_annual_labels'],3);
  assert.equal(r.metrics['coverage.publisher_months'],131);
  assert.equal(r.metrics['coverage.older_pinned_listed_months'],130);
  assert.equal(r.metrics['coverage.pinned_whole_zip_months'],128);
  assert.equal(r.metrics['national.cimt_observed_month_slots'],95);
  assert.equal(r.metrics['market.line_occurrences'],undefined);
  assert.equal(r.retiredResearchInputs,12);
});

test('one physical path and one metric owner; wrong grains, tiers and primary views rejected',()=>{
  const duplicateInput=fresh();
  duplicateInput.datasets[1].inputs.push(duplicateInput.datasets[0].inputs[0]);
  assert.throws(()=>validateBindings(duplicateInput,{inventory}),/Duplicate owner/);
  const duplicateMetric=fresh();
  duplicateMetric.datasets[0].metrics.push(duplicateMetric.datasets[0].metrics[0]);
  assert.throws(()=>validateBindings(duplicateMetric,{inventory}),/Duplicate metric owner/);
  const wrongOperation=fresh();
  wrongOperation.datasets[0].metrics[2].operation='count-distinct-group-key';
  assert.throws(()=>validateBindings(wrongOperation,{inventory}),/sum-group-row-weight/);
  const wrongScope=fresh();
  dataset(wrongScope,'ndc-review-directory').publicationScope='active-runtime';
  assert.throws(()=>validateBindings(wrongScope,{inventory}),/Wrong publication scope/);
  const wrongTier=fresh();
  dataset(wrongTier,'ndc-review-directory').tier='canonical-release-evidence';
  assert.throws(()=>validateBindings(wrongTier,{inventory}),/reviewed-upstream-registry/);
  const wrongView=fresh();
  dataset(wrongView,'stago-fda-archive-history').primaryView='#/partners';
  assert.throws(()=>validateBindings(wrongView,{inventory}),/Owning component outside route/);
  const wrongComponent=fresh();
  dataset(wrongComponent,'stago-fda-archive-history').primaryComponent='src/ShipmentReceiptCalendar.tsx';
  assert.throws(()=>validateBindings(wrongComponent,{inventory}),/does not reach tracked input/);
});

test('wrong recorded source bytes or actual metric counts fail closed',()=>{
  const wrongHash=fresh();
  wrongHash.datasets[0].inputs[0].projectionSha256='f'.repeat(64);
  assert.throws(()=>validateBindings(wrongHash,{inventory}),/Projection receipt mismatch/);
  const wrongCount=fresh();
  dataset(wrongCount,'cimt-equipment').metrics[1].expected=96;
  assert.throws(()=>validateTradeRegistry(wrongCount,{inventory}),/Metric receipt mismatch national.cimt_observed_month_slots/);
});

test('historical totals cannot use group counts; coverage and CIMT hold unknowns as null',()=>{
  const {documents}=validateBindings(fresh(),{inventory});
  const unavailableCanadian=structuredClone(documents);
  unavailableCanadian.get('ca-cid-major-importer-listings')[0].document.find(c=>c.year===2015&&c.grain==='HS6').available=true;
  assert.throws(()=>measure(unavailableCanadian),/Expected values/);
  const changed=structuredClone(documents);
  changed.get('stago-fda-archive-history')[0].document.rows[0][5]++;
  assert.throws(()=>measure(changed),/Expected values/);
  const replacedUnknown=structuredClone(documents);
  replacedUnknown.get('fda-shipment-receipt-coverage')[0].document.months.find(r=>r.status==='unknown').memberReceipts=0;
  assert.throws(()=>measure(replacedUnknown),/Unknown receipt must be null/);
  const wrongUnknownNames=structuredClone(documents);
  wrongUnknownNames.get('fda-shipment-receipt-coverage')[0].document.unknownMonths[0]='2021-06';
  assert.throws(()=>measure(wrongUnknownNames),/2021-0/);
  const annualZero=structuredClone(documents);
  annualZero.get('cimt-equipment')[0].document.years.find(r=>r.valueCad===null).valueCad=0;
  assert.throws(()=>measure(annualZero),/CIMT partial annual value must remain null/);
});

test('optional no-network historical build fixture verification binds retired market and NDC bytes', {
  skip:!process.env.TRADE_REGISTRY_BUILT_DIR&&'Set TRADE_REGISTRY_BUILT_DIR to an already-built exact dist',
},()=>{
  const opts={inventory,generatedDir:process.env.TRADE_REGISTRY_BUILT_DIR};
  const r=validateTradeRegistry(fresh(),opts);
  assert.deepEqual([r.checkedProjectionDigests,r.generatedPendingLocalBuild,r.checkedMetricReceipts],[25,0,31]);
  assert.equal(r.metrics['market.line_occurrences'],291602);
  assert.equal(r.metrics['registry.ndc_products'],30433);
  const wrong=fresh();
  dataset(wrong,'market-fda-import-shards').inputs[1].projectionSha256='1'.repeat(64);
  assert.throws(()=>validateBindings(wrong,opts),/Expected values/);
  const {documents}=validateBindings(fresh(),opts);
  const wrongShard=structuredClone(documents);
  wrongShard.get('market-fda-import-shards')[0].document.periods[0].sha256='f'.repeat(64);
  assert.throws(()=>measure(wrongShard),/Market index receipt disagrees/);
});
