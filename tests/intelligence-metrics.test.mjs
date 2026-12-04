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
test('canonical count-only projection visits each row once and agrees with the full registry',()=>{
  const first=release.claims[0];
  const refusal=release.claims.find(row=>row.grain==='FDA refusal line');
  assert.ok(refusal);
  const cohort=Object.freeze([first,first,refusal,
    {...refusal,sourceId:first.sourceId},{...first,id:'distinct',sourceId:first.sourceId}]);
  const exact=(rows)=>({
    claims:selectClaimMetric('published-findings',rows).value,
    sources:selectClaimMetric('contributing-sources',rows).value,
    refusalLines:selectClaimMetric('published-refusal-lines',rows).value,
  });
  for(const rows of [cohort,[],[...cohort].reverse(),...[
    '#/overview','#/overview?q=not-found','#/overview?country=FR',
    '#/evidence?q=3009022753','#/products?country=CA',
  ].map(hash=>selectClaims(release,parseRoute(hash)))]){
    let visits=0;
    const tracked=new Proxy(rows,{get(target,key,receiver){
      if(typeof key==='string'&&/^\d+$/.test(key))visits++;
      return Reflect.get(target,key,receiver);
    }});
    assert.deepEqual(canonicalEvidenceCounts(tracked),exact(rows));
    assert.equal(visits,rows.length);
  }
});
test('count-only and full metric paths both exclude only null keys',()=>{
  const first=release.claims.find(row=>row.grain!=='FDA refusal line');
  const refusal=release.claims.find(row=>row.grain==='FDA refusal line');
  assert.ok(first&&refusal);
  const noClaim={...refusal,id:null,sourceId:'source-without-claim'};
  const noSource={...refusal,id:'claim-without-source',sourceId:null};
  const neither={...first,id:null,sourceId:null};
  assert.deepEqual(canonicalEvidenceCounts([neither]),{claims:0,sources:0,refusalLines:0});
  assert.deepEqual(canonicalEvidenceCounts([noClaim]),{claims:0,sources:1,refusalLines:0});
  assert.deepEqual(canonicalEvidenceCounts([noSource]),{claims:1,sources:0,refusalLines:1});
  const blank={...refusal,id:'',sourceId:''};
  const duplicateRegular={...first,id:'claim-without-source',sourceId:'source-without-claim'};
  const cohort=[neither,noSource,noClaim,noSource,blank,duplicateRegular,blank];
  assert.deepEqual(canonicalEvidenceCounts(cohort),{claims:2,sources:2,refusalLines:2});
  assert.deepEqual(canonicalEvidenceCounts(cohort),{
    claims:selectClaimMetric('published-findings',cohort).value,
    sources:selectClaimMetric('contributing-sources',cohort).value,
    refusalLines:selectClaimMetric('published-refusal-lines',cohort).value,
  });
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
