import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {tradeArchiveRows,tradeArchiveYear,tradeFt900Comparison,tradeRefusalRows} from '../src/trade-analytics.ts';
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'));
const issues=[
  ...read('src/ft900-jan-sep-2025.runtime.json'),
  ...read('src/ft900-q4-2025.runtime.json'),
  ...read('lanes/k-i-ft900-2026-vintage-cohort/runtime.json'),
];
const archive=read('lanes/g-trade-coverage-batch/shipment-receipt-runtime.json');

test('market chart keeps first prints and exact next-issue same-period comparators distinct',()=>{
  const latest='2026-09';
  assert.equal(issues.length,21);
  const first=tradeFt900Comparison(issues,latest,'2026-08','first-prints');
  assert.deepEqual(first.prints.map(p=>[p.issueMonth,p.statisticalMonth,p.value,p.origin]),[
    ['2026-08','2026-08',5645,'first-print'],['2026-09','2026-09',5543,'first-print']]);
  assert.equal(first.axisMaximum,6000);
  const same=tradeFt900Comparison(issues,latest,'2026-08','same-period');
  assert.deepEqual(same.prints.map(p=>[p.issueMonth,p.statisticalMonth,p.value,p.revisedMarkerPrinted]),[
    ['2026-08','2026-08',5645,false],['2026-09','2026-08',5643,true]]);
  assert.deepEqual(tradeFt900Comparison(issues,latest,'2025-03','same-period').prints.map(p=>[p.issueMonth,p.value,p.revisedMarkerPrinted]),[
    ['2025-03',5666,false],['2025-04',5722,false]]);
  assert.deepEqual(tradeFt900Comparison(issues,latest,'2025-12','same-period').prints.map(p=>[p.issueMonth,p.value]),[
    ['2025-12',5122],['2026-01',5123]]);
  for(const issue of issues.slice(0,-1))assert.ok(tradeFt900Comparison(issues,latest,issue.statisticalMonth,'same-period'));
  assert.equal(tradeFt900Comparison(issues,latest,'2026-02','same-period').prints[1].value,5419);
  assert.equal(tradeFt900Comparison(issues,latest,latest,'same-period'),undefined);
  assert.equal(tradeFt900Comparison(issues,latest,'2026-10','first-prints'),undefined);
  assert.equal(tradeFt900Comparison([...issues,issues[0]],latest,'2025-01','same-period'),undefined);
  assert.equal(tradeFt900Comparison(issues.filter(i=>i.statisticalMonth!=='2025-04'),latest,'2025-03','same-period'),undefined);
});

test('archive heatmap is a projection of the same listed year cohort, not shipment data or zero fill',()=>{
  const years=Array.from({length:11},(_,i)=>String(2016+i));
  const totals=years.map(y=>tradeArchiveYear(archive.months,y));
  const sum=field=>totals.reduce((acc,view)=>acc+view.counts[field],0);
  assert.equal(sum('listed'),130);
  assert.equal(sum('wholeZip'),66);
  assert.equal(sum('membersOnly'),1);
  assert.equal(sum('unknown'),63);
  assert.equal(sum('notListed'),2);
  const last=totals.at(-1);
  assert.deepEqual(last.counts,{listed:10,wholeZip:0,membersOnly:1,unknown:9,notListed:2});
  assert.deepEqual(last.tiles.slice(-3),[
    {month:'2026-10',status:'upstream_members_only',memberReceipts:4},
    {month:'2026-11',status:'not-listed',memberReceipts:null},
    {month:'2026-12',status:'not-listed',memberReceipts:null}]);
  assert.equal(tradeArchiveRows(last,'').length,10);
  assert.deepEqual(tradeArchiveRows(last,'2026-01'),[{month:'2026-01',status:'unknown',memberReceipts:null}]);
  assert.deepEqual(tradeArchiveRows(last,'2026-11'),[]);
  assert.equal(tradeArchiveYear(archive.months,'2027'),undefined);
  assert.equal(tradeArchiveYear([...archive.months,archive.months[0]],'2016'),undefined);
  assert.equal(tradeArchiveYear([{month:'2026-01',status:'unknown',memberReceipts:0}],'2026'),undefined);
  assert.equal(tradeArchiveYear([{month:'2026-01',status:'upstream_members_only',memberReceipts:0}],'2026'),undefined);
});

test('shared refusal register rows preserve canonical route, evidence jurisdiction and exact FEI grain',()=>{
  const release=validateRelease(read('public/data/release.json'));
  const route=parseRoute('#/trade?country=US');
  const rows=tradeRefusalRows(release,route);
  assert.equal(rows.length,2);
  assert.deepEqual(rows.map(r=>r.id),selectClaims(release,route).map(c=>c.id));
  for(const row of rows){
    assert.equal(row.cells.evidenceJurisdiction,'US');
    assert.match(row.cells.manufacturerFei,/^\d{10}$/);
    assert.equal(parseRoute(row.detail.href).record,row.id);
    assert.equal(parseRoute(row.detail.href).jurisdiction,'US');
    assert.equal(row.detail.openerKey,'analytics:'+row.id);
    assert.ok(row.cells.publisher&&row.cells.locator);
    assert.ok(Object.keys(row.cells).every(k=>!/(origin|destination|product|tariff|rate)/i.test(k)));
  }
  const searched=tradeRefusalRows(release,parseRoute('#/trade?q=Tcoag&country=US'));
  assert.equal(searched.length,1);
  assert.equal(parseRoute(searched[0].detail.href).q,'Tcoag');
  for(const bad of ['#/trade?country=FR','#/trade?q=missing','#/products','#/trade?record='+rows[0].id])
    assert.deepEqual(tradeRefusalRows(release,parseRoute(bad)),[]);
});
