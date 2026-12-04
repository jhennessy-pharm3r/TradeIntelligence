import test from 'node:test';
import assert from 'node:assert/strict';
import {history,parseHistory,historyHref,selectHistory,summarizeHistory,historyCsv,historicalArchiveMonths,historicalSelectionCoverage} from '../src/stago-history/model.ts';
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
