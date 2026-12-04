import test from 'node:test';
import assert from 'node:assert/strict';
import {history,parseHistory,historyHref,selectHistory,summarizeHistory,historyCsv,historyExportReceipt,historicalArchiveMonths,historicalSelectionCoverage} from '../src/stago-history/model.ts';
test('historical archive aggregation keeps candidates, repeated payload and exact FEI separate',()=>{
 const f=parseHistory('#/trade');const s=summarizeHistory(selectHistory(f));
 assert.equal(s.total,13239);assert.equal(s.by.fei.size,10);assert.equal(s.by.origin.size,9);assert.equal(s.by.code.size,65);
 assert.equal(history.audit.candidates,2257);assert.equal(history.audit.distinctPayloadRows,15461);assert.equal(history.months.length,128);
 const next={...f,year:'2024',origin:'FR'};assert.deepEqual(parseHistory(historyHref('#/trade?country=US',next)),next);
 const rows=selectHistory(next);assert.ok(rows.length>0&&rows.every(r=>r[0].startsWith('2024')&&r[2]==='FR'));
 assert.match(historyCsv(rows),/reviewed-upstream/);assert.ok(!history.rows.some(r=>r[0]==='2021-07'||r[0]==='2025-03'));
});

test('manufacturer results distinguish observed, scoped zero and uncovered periods',()=>{
 const exact='#/trade?at-stago-history-fei=2245451&at-stago-history-month=';
 const scope=(month)=>{
  const f=parseHistory(exact+month);
  return historicalSelectionCoverage(f,summarizeHistory(selectHistory(f)).total);
 };
 assert.equal(historicalArchiveMonths.length,131);
 assert.deepEqual(historicalArchiveMonths.filter(m=>!m.reviewed).map(m=>m.month),['2021-07','2025-03','2026-11']);
 assert.deepEqual(scope('2016-01'),{listedMonths:1,reviewedMonths:1,unreviewedMonths:0,status:'observed'});
 assert.deepEqual(scope('2016-02'),{listedMonths:1,reviewedMonths:1,unreviewedMonths:0,status:'zero-in-reviewed-selection'});
 for(const m of ['2021-07','2026-11']){
  const f=parseHistory(exact+m);
  assert.equal(f.month,m);
  assert.deepEqual(parseHistory(historyHref('#/trade?country=US',f)),f);
  assert.deepEqual(selectHistory(f),[]);
  assert.deepEqual(scope(m),{listedMonths:1,reviewedMonths:0,unreviewedMonths:1,status:'archive-not-covered'});
 }
 assert.equal(scope('2027-01').status,'period-not-listed');
 const mixed=parseHistory('#/trade?at-stago-history-year=2021');
 assert.deepEqual(historicalSelectionCoverage(mixed,summarizeHistory(selectHistory(mixed)).total),
  {listedMonths:12,reviewedMonths:11,unreviewedMonths:1,status:'observed'});
});

test('unknown, malformed and conflicting explicit dates fail closed instead of broadening the scope',()=>{
 for(const hash of [
   '#/trade?at-stago-history-year=not-a-year',
   '#/trade?at-stago-history-year=2030',
   '#/trade?at-stago-history-month=not-a-month',
   '#/trade?at-stago-history-month=2026-99',
   '#/trade?at-stago-history-month=2030-01',
   '#/trade?at-stago-history-month=&at-stago-history-month=2027-01',
   '#/trade?at-stago-history-year=2021&at-stago-history-month=2026-11',
 ]){
  const period=parseHistory(hash);
  assert.ok(period.year||period.month);
  assert.deepEqual(selectHistory(period),[]);
  assert.equal(historicalSelectionCoverage(period,0).status,'period-not-listed');
 }
});

test('historical period duplicates retain multiplicity without changing unrelated URL-copy behavior',async()=>{
 const {dashboardScopeHref}=await import('../src/dashboard-route.ts');
 const {carryAnalysisParams}=await import('../src/analytics/analytical-table.ts');
 const {parseRoute}=await import('../src/model.ts');
 for(const [name,value] of [['year','2030'],['month','2027-01']]){
  const field='at-stago-history-'+name;
  const before='#/trade?'+field+'='+value+'&'+field+'=&at-stago-history-fei=2245451&at-fixt-sort=a&at-fixt-sort=b';
  const urls=[dashboardScopeHref({...parseRoute(before),jurisdiction:'US'},before),
              carryAnalysisParams('#/trade?geo=US&'+field+'=2016',before)];
  for(const url of urls){
   const params=new URLSearchParams(url.split('?')[1]);
   assert.deepEqual(params.getAll(field),[value,'']);
   assert.deepEqual(params.getAll('at-fixt-sort'),['b']);
   assert.equal(params.get('at-stago-history-fei'),'2245451');
   assert.equal(parseHistory(url)[name],'unlisted');
   assert.deepEqual(selectHistory(parseHistory(url)),[]);
  }
  assert.equal(carryAnalysisParams('#/trade?geo=US',before,'other'),'#/trade?geo=US');
 }
});

test('every explicit non-date historical filter fails closed for unknown or conflicting values',()=>{
 const base='#/trade?at-stago-history-month=2024-10';
 for(const [field,index] of [['fei',1],['origin',2],['code',3],['disposition',4]]){
  const key='at-stago-history-'+field;
  const [valid,other]=[...new Set(history.rows.map(row=>row[index]))];
  const get=(...values)=>parseHistory(base+'&'+new URLSearchParams(values.map(v=>[key,v])));
  for(const values of [['not-in-reviewed-archive'],['',valid],[valid,''],[valid,other],[valid,'not-in-reviewed-archive']]){
   const selection=get(...values);
   assert.equal(selection[field],'unlisted');
   assert.deepEqual(selectHistory(selection),[]);
   assert.deepEqual(historicalSelectionCoverage(selection,0),{
    listedMonths:1,reviewedMonths:1,unreviewedMonths:0,status:'unsupported-filter'
   });
   assert.equal(parseHistory(historyHref(base,selection))[field],'unlisted');
  }
  assert.deepEqual(get(valid,valid),get(valid));
  assert.deepEqual(get('',''),get(''));
  assert.ok(selectHistory(get(valid)).every(row=>row[0]==='2024-10'&&row[index]===valid));
  assert.ok(!historyHref(base,get('not-in-reviewed-archive')).includes('not-in-reviewed-archive'));
  const direct={...parseHistory(base),[field]:'not-in-reviewed-archive'};
  assert.deepEqual(selectHistory(direct),[]);
  assert.equal(historicalSelectionCoverage(direct,0).status,'unsupported-filter');
 }
});

test('conflicting historical dimensions survive unrelated route copying without widening',async()=>{
 const {dashboardScopeHref}=await import('../src/dashboard-route.ts');
 const {carryAnalysisParams}=await import('../src/analytics/analytical-table.ts');
 const {parseRoute}=await import('../src/model.ts');
 const field='at-stago-history-fei';
 const old='#/trade?'+field+'=&'+field+'=2245451&at-other-sort=a&at-other-sort=b';
 for(const next of [dashboardScopeHref({...parseRoute(old),jurisdiction:'US'},old),
                    carryAnalysisParams('#/trade?geo=US&'+field+'=3003943960',old)]){
  const p=new URLSearchParams(next.split('?')[1]);
  assert.deepEqual(p.getAll(field),['','2245451']);
  assert.deepEqual(p.getAll('at-other-sort'),['b']);
  assert.equal(parseHistory(next).fei,'unlisted');
  assert.deepEqual(selectHistory(parseHistory(next)),[]);
  const corrected=parseHistory(historyHref(next,{...parseHistory(next),fei:'2245451'}));
  assert.equal(corrected.fei,'2245451');
  const rows=selectHistory(corrected);
  assert.equal(summarizeHistory(rows).total,57);
  assert.equal(historyCsv(rows).trimEnd().split('\r\n').length-1,25);
 }
});

test('coverage receipt distinguishes byte-identical reviewed-empty CSVs without changing their compatibility',async()=>{
 const {createHash}=await import('node:crypto');
 const exact='#/trade?at-stago-history-fei=3005261996&';
 const year=parseHistory(exact+'at-stago-history-year=2021');
 const june=parseHistory(exact+'at-stago-history-month=2021-06');
 const empty=historyCsv(selectHistory(june));
 assert.equal(historyCsv(selectHistory(year)),empty);
 assert.equal(createHash('sha256').update(empty).digest('hex'),'b49db1641c58d6085c7a89510711dc97a9166fc91b1b983314284eae7bd5c348');
 const a=historyExportReceipt(year),b=historyExportReceipt(june);
 for(const item of [a,b]){
  assert.equal(item.status,'zero-in-reviewed-selection');
  assert.equal(item.grouped_row_count,0);
  assert.equal(item.archive_line_observations,0);
  assert.deepEqual(item.rows,[]);
  assert.equal(item.selected_filters.reported_manufacturer_fei,'3005261996');
  assert.equal(item.provenance.upstream_commit,history.upstreamCommit);
  assert.match(item.row_grain,/archive filename month/);
  assert.match(item.limits.join(' '),/not distinct FDA entry\/document\/line identifiers, unique shipments/);
 }
 assert.equal(a.selected_filters.archive_year,'2021');
 assert.equal(a.selected_filters.archive_month,null);
 assert.equal(b.selected_filters.archive_year,null);
 assert.equal(b.selected_filters.archive_month,'2021-06');
 assert.deepEqual(a.coverage.listed_months,Array.from({length:12},(_,i)=>'2021-'+String(i+1).padStart(2,'0')));
 assert.deepEqual(a.coverage.unknown_months,['2021-07']);
 assert.deepEqual(a.coverage.reviewed_months,a.coverage.listed_months.filter(month=>month!=='2021-07'));
 assert.deepEqual(b.coverage,{listed_months:['2021-06'],reviewed_months:['2021-06'],unknown_months:[]});
 assert.equal(historyExportReceipt(parseHistory(exact+'at-stago-history-month=2021-07')),undefined);
});

test('coverage export projects the same ordered aggregate groups, count and safe filter provenance',()=>{
 const f=parseHistory('#/trade?at-stago-history-year=2021&q=discard+search+text&country=FR');
 const selected=selectHistory(f),payload=historyExportReceipt(f);
 assert.equal(payload.status,'observed');
 assert.equal(payload.grouped_row_count,345);
 assert.equal(payload.archive_line_observations,1128);
 assert.deepEqual(payload.coverage.unknown_months,['2021-07']);
 assert.deepEqual(payload.rows,selected.map(([archive_month,reported_manufacturer_fei,reported_origin,fda_product_code,fda_disposition,archive_line_observations])=>({
  archive_month,reported_manufacturer_fei,reported_origin,fda_product_code,fda_disposition,archive_line_observations,
  evidence_tier:'reviewed-upstream',upstream_commit:history.upstreamCommit,
 })));
 assert.equal(payload.archive_line_observations,payload.rows.reduce((n,r)=>n+r.archive_line_observations,0));
 assert.match(payload.provenance.publisher_inventory_sha256,/^[0-9a-f]{64}$/);
 assert.equal(JSON.stringify(payload).includes('discard search text'),false);
 const [,fei,o,c,d]=selected[0];
 const path='#/trade?'+new URLSearchParams(Object.entries({year:'2021',month:selected[0][0],fei,origin:o,code:c,disposition:d}).map(([k,v])=>['at-stago-history-'+k,v]));
 const full=historyExportReceipt(parseHistory(path));
 assert.deepEqual(full.selected_filters,{archive_year:'2021',archive_month:selected[0][0],reported_manufacturer_fei:fei,reported_origin:o,fda_product_code:c,fda_disposition:d});
 assert.equal(full.grouped_row_count,1);
 for(const params of ['at-stago-history-fei=9999999999','at-stago-history-origin=unsupported',
                       'at-stago-history-code=unsupported','at-stago-history-disposition=unsupported',
                       'at-stago-history-fei=&at-stago-history-fei=2245451','at-stago-history-month=2027-01',
                       'at-stago-history-month=2021-07','at-stago-history-month=2025-03','at-stago-history-month=2026-11']){
  assert.equal(historyExportReceipt(parseHistory('#/trade?'+params)),undefined);
 }
});
