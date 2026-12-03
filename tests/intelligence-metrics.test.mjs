import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseRoute,selectClaims,validateRelease,summarizeEvidence} from '../src/model.ts';
import {selectClaimMetric,canonicalEvidenceCounts,claimMetricDefinitions} from '../src/intelligence-metrics.ts';
import {archiveCoverageMetric,reconcileArchiveMetric} from '../src/archive-coverage-metrics.ts';
import {publisherArchiveInventory} from '../src/fda-publisher-archive-inventory.ts';
import {shipmentArchiveCurrent} from '../src/shipment-archive-current.ts';
import {history,summarizeHistory,historyCsv} from '../src/stago-history/model.ts';
import {getDashboardScope} from '../src/enterprise-dashboard.ts';

const release=validateRelease(JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url))));
test('shared claim registry is keyed, deduplicated and scoped; repeated join rows cannot inflate a metric',()=>{
  const all=release.claims,duplicated=[...all,...all.slice(0,20),...all.filter(x=>x.grain==='FDA refusal line')];
  const counts=canonicalEvidenceCounts(all);
  assert.deepEqual(counts,{claims:122,sources:50,refusalLines:2});
  assert.deepEqual(canonicalEvidenceCounts(duplicated),counts);
  assert.deepEqual(summarizeEvidence(duplicated),counts);
  assert.equal(selectClaimMetric('catalogue-ref-strings',duplicated).value,30);
  assert.equal(selectClaimMetric('published-findings',duplicated,'products').value,92);
  assert.equal(selectClaimMetric('qualifying-external-roles',duplicated).value,0);
  for(const id of Object.keys(claimMetricDefinitions)){
    const result=selectClaimMetric(id,duplicated);
    assert.equal(result.keys.length,result.value);
    assert.equal(new Set(result.claimIds).size,result.claimIds.length);
    assert.equal(result.definition.operator,'distinct');
  }
  for(const routeHash of ['#/overview','#/trade?q=3009022753&country=US','#/products','#/overview?q=NOT_FOUND']){
    const route=parseRoute(routeHash),visible=selectClaims(release,route);
    const normal=getDashboardScope(release,route,visible),fanout=getDashboardScope(release,route,[...visible,...visible]);
    assert.deepEqual(fanout.metrics,normal.metrics);
    assert.deepEqual(fanout.chart?.rows.map(x=>x.count),normal.chart?.rows.map(x=>x.count));
  }
});
test('one current publisher denominator and explicitly separate prior snapshot; unknown never zero',()=>{
  const r=archiveCoverageMetric;
  assert.equal(r.current.listedMonths,131);assert.equal(r.current.receiptMonths,128);
  assert.deepEqual(r.current.unknownMonths,['2021-07','2025-03','2026-11']);
  assert.equal(r.pinned.listedMonths,130);assert.equal(r.pinned.receiptMonths,128);
  assert.equal(r.independentLineCount,null);
  assert.equal(r.current.receiptMonths,history.months.length);
  assert.throws(()=>reconcileArchiveMetric({...publisherArchiveInventory,listedCount:130},shipmentArchiveCurrent),/do not reconcile/);
  assert.throws(()=>reconcileArchiveMetric(publisherArchiveInventory,{...shipmentArchiveCurrent,months:[...shipmentArchiveCurrent.months,shipmentArchiveCurrent.months[0]]}),/do not reconcile/);
});
test('weighted history projections fail closed on duplicate aggregate keys, while actual archive overlap stays disclosed',()=>{
  assert.equal(summarizeHistory(history.rows).total,13239);
  assert.equal(history.audit.exact-history.audit.exactDistinctPayloadRows,35);
  const row=history.rows[0],duplicate=[row,[...row]];
  assert.throws(()=>summarizeHistory(duplicate),/duplicate historical archive group/);
  assert.throws(()=>historyCsv(duplicate),/duplicate historical archive group/);
  assert.throws(()=>summarizeHistory([[...row.slice(0,5),0]]),/Invalid or duplicate/);
});
