import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {manufacturerFeiMonthCoverage as coverage} from '../src/stago-history/fei-month-coverage.ts';
import {emptyFilter,parseHistory,history,historicalArchiveMonths,selectHistory,historyExportReceipt,historyHref} from '../src/stago-history/model.ts';

const checked={scopedFeis:10,listedSlots:1310,unknownSlots:30,positiveSlots:594,noRetainedRowSlots:686};
test('the unfiltered FEI-month scope matches the independently replayed aggregate (not occurrence counts)',()=>{
  assert.deepEqual(coverage(emptyFilter),checked);
  assert.notEqual(coverage(emptyFilter).positiveSlots,history.audit.exact);
});

test('selected FEI and month use exact grouped evidence; no match is not unknown',()=>{
  const fei='2245451';
  assert.deepEqual(coverage({...emptyFilter,fei,month:'2016-01'}),{
    scopedFeis:1,listedSlots:1,unknownSlots:0,positiveSlots:1,noRetainedRowSlots:0,
  });
  assert.deepEqual(coverage({...emptyFilter,fei,month:'2016-02'}),{
    scopedFeis:1,listedSlots:1,unknownSlots:0,positiveSlots:0,noRetainedRowSlots:1,
  });
  for(const month of ['2021-07','2025-03','2026-11']){
    assert.deepEqual(coverage({...emptyFilter,fei,month}),{
      scopedFeis:1,listedSlots:1,unknownSlots:1,positiveSlots:null,noRetainedRowSlots:null,
    });
  }
});

test('all exact FEIs independently reconcile each selected year; the FEI/month denominator does not follow other valid dimensions',()=>{
  const feis=[...new Set(history.rows.map(r=>r[1]))];
  const [, ,origin,code,disposition]=history.rows[0];
  for(const filter of [{...emptyFilter,year:'2021'},{...emptyFilter,year:'2026'},{...emptyFilter,month:'2026-10'}]){
    const rollup=coverage(filter);
    for(const measure of ['listedSlots','unknownSlots','positiveSlots','noRetainedRowSlots']){
      assert.equal(rollup[measure],feis.reduce((n,fei)=>n+coverage({...filter,fei})[measure],0));
    }
    assert.deepEqual(coverage({...filter,origin,code,disposition}),rollup);
  }
});

test('unsupported FEIs/dimensions and invalid, duplicated or inconsistent dates do not broaden',()=>{
  for(const scope of ['at-stago-history-fei=9999999999','at-stago-history-fei=2245451&at-stago-history-fei=3002806856','at-stago-history-origin=ZZ','at-stago-history-origin=US&at-stago-history-origin=FR',
                      'at-stago-history-month=2026-12','at-stago-history-year=2021&at-stago-history-month=2026-01','at-stago-history-month=2016-01&at-stago-history-month=2016-02']){
    assert.equal(coverage(parseHistory('#/trade?'+scope)),undefined,scope);
  }
});

test('each listed month partitions selected FEIs without treating missing archives as numeric zeros',()=>{
  for(const {month,reviewed} of historicalArchiveMonths){
    const c=coverage({...emptyFilter,month});
    assert.equal(c.listedSlots,c.scopedFeis);
    if(reviewed){
      assert.equal(c.unknownSlots,0);
      assert.equal(c.positiveSlots+c.noRetainedRowSlots,c.listedSlots);
    }else{
      assert.equal(c.unknownSlots,c.listedSlots);
      assert.equal(c.positiveSlots,null);
      assert.equal(c.noRetainedRowSlots,null);
    }
  }
});

// Private optional pin check: no client import of the source-audit receipt.
test('optional exact #395 source witness matches this projection', {skip:!process.env.STAGO_ROLE_MONTH_RECEIPT},()=>{
  const bytes=readFileSync(process.env.STAGO_ROLE_MONTH_RECEIPT);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'557deeb6f739c75dbcca16ac42ed034b2eaa4a922162aca25504b881a0acedd5');
  const a=JSON.parse(bytes).manufacturer_selected_projection;
  assert.deepEqual(coverage(emptyFilter),{scopedFeis:a.fei_count,listedSlots:a.listed_month_slots,
    unknownSlots:a.unknown_archive_slots,positiveSlots:a.positive_slots,noRetainedRowSlots:a.reviewed_no_match_slots});
});

test('literal question marks within historical values are not mistaken for a second query boundary',()=>{
  for(const [hash,key] of [
    ['#/trade?at-stago-history-fei=2245451?garbage','fei'],
    ['#/trade?at-stago-history-origin=US?bogus&at-stago-history-origin=FR','origin'],
    ['#/trade?at-stago-history-origin=US?bogus&at-stago-history-fei=2245451','origin'],
    ['#/trade?at-stago-history-origin=US&at-stago-history-origin=FR?bogus','origin'],
  ]){
    const selected=parseHistory(hash);
    assert.equal(selected[key],'unlisted',hash);
    assert.equal(coverage(selected),undefined,hash);
    assert.deepEqual(selectHistory(selected),[],hash);
    assert.equal(historyExportReceipt(selected),undefined,hash);
  }
});

test('the first hash query delimiter leaves unrelated question marks and later filters intact',()=>{
  const hash='#/trade?q=what?why&at-stago-history-month=2016-01&country=US&at-stago-history-fei=2245451';
  const selected=parseHistory(hash);
  assert.equal(coverage(selected).listedSlots,1);
  assert.equal(coverage(selected).positiveSlots,1);
  const current=historyHref(hash,{...selected,origin:'FR'});
  const params=new URLSearchParams(current.slice(current.indexOf('?')));
  assert.equal(params.get('q'),'what?why');
  assert.equal(params.get('country'),'US');
  assert.deepEqual(parseHistory(current),{...selected,origin:'FR'});
});

test('inside-app copy cannot turn an invalid historical query into an exportable selection',async()=>{
  const {carryAnalysisParams}=await import('../src/analytics/analytical-table.ts');
  const fei='at-stago-history-fei',origin='at-stago-history-origin';
  const detail='#/trade?record=example&country=US';
  for(const [hash,key,escaped] of [
    ['#/trade?'+fei+'=2245451?garbage',fei,['2245451?garbage']],
    ['#/trade?'+origin+'=US?bogus&'+origin+'=FR',origin,['US?bogus','FR']],
    ['#/trade?q=what?why&'+origin+'=US&'+origin+'=FR',origin,['US','FR']],
  ]){
    const next=carryAnalysisParams(detail,hash);
    const params=new URLSearchParams(next.slice(next.indexOf('?')));
    assert.deepEqual(params.getAll(key),escaped);
    assert.equal(params.get('record'),'example');
    assert.equal(params.has('q'),false);
    const selected=parseHistory(next);
    assert.deepEqual(selectHistory(selected),[]);
    assert.equal(historyExportReceipt(selected),undefined);
  }
  const normal='#/trade?'+fei+'=2245451&at-stago-history-month=2016-01&at-other-sort=a&at-other-sort=b';
  const next=carryAnalysisParams(detail,normal);
  assert.deepEqual(parseHistory(next),parseHistory(normal));
  assert.deepEqual(historyExportReceipt(parseHistory(next)),historyExportReceipt(parseHistory(normal)));
  assert.equal(new URLSearchParams(next.slice(next.indexOf('?'))).get('at-other-sort'),'b');
  assert.equal(carryAnalysisParams(detail,normal,'unrelated'),detail);
});

test('refusal drill-through carries only historical fields and keeps competing values',async()=>{
  const {historicalRouteScope}=await import('../src/stago-history/params.ts');
  const origin='at-stago-history-origin', fei='at-stago-history-fei';
  const bad='#/trade?'+origin+'=US?bogus&'+origin+'=FR&'+fei+'=2245451&geo=US&at-other-sort=x';
  const copied=historicalRouteScope(bad);
  assert.deepEqual([...copied],[[origin,'US?bogus'],[origin,'FR'],[fei,'2245451']]);
  const returned=parseHistory('#/trade?record=example&'+copied);
  assert.equal(returned.origin,'unlisted');
  assert.equal(coverage(returned),undefined);
  assert.equal(historyExportReceipt(returned),undefined);
  assert.equal(historicalRouteScope('#/trade').size,0);
  const normal='#/trade?q=what?why&'+fei+'=2245451&at-stago-history-month=2016-01';
  const after=parseHistory('#/trade?record=example&'+historicalRouteScope(normal));
  assert.deepEqual(historyExportReceipt(after),historyExportReceipt(parseHistory(normal)));
});

test('only the refusal table writer preserves the entire sibling history query through control changes',async()=>{
  const {analysisViewHref,parseAnalysisView}=await import('../src/analytics/analytical-table.ts');
  const id='trade-fda-refusals',path='#/trade';
  const columns=[{key:'firm',label:'Firm',primary:true},{key:'publisher',label:'Publisher',defaultVisible:false}];
  const origin='at-stago-history-origin',month='at-stago-history-month';
  const initial=path+'?'+month+'=2016-01&'+origin+'=US?bogus&'+origin+'=FR';
  const view=parseAnalysisView(initial,id,columns,[]);
  for(const patch of [{search:'firm'}, {visible:['firm','publisher']}, {pageSize:10,page:2}]){
    const url=analysisViewHref(initial,id,{...view,...patch},columns);
    const carried=new URLSearchParams(url.slice(url.indexOf('?')));
    assert.deepEqual(carried.getAll(origin),['US?bogus','FR']);
    assert.equal(carried.get(month),'2016-01');
    assert.equal(historyExportReceipt(parseHistory(url)),undefined);
    assert.deepEqual(parseAnalysisView(url,id,columns,[]),{...view,...patch});
  }
  const normal=path+'?'+month+'=2016-01&at-stago-history-fei=2245451';
  assert.deepEqual(historyExportReceipt(parseHistory(analysisViewHref(normal,id,{...view,search:'firm'},columns))),
                   historyExportReceipt(parseHistory(normal)));
  const alias=initial.replace('#/trade','#trade');
  const aliasWritten=analysisViewHref(alias,id,{...view,search:'firm'},columns);
  assert.ok(aliasWritten.startsWith('#trade?'));
  assert.deepEqual(new URLSearchParams(aliasWritten.slice(aliasWritten.indexOf('?'))).getAll(origin),['US?bogus','FR']);
  assert.equal(historyExportReceipt(parseHistory(aliasWritten)),undefined);
  // Keep legacy serialization for unrelated table IDs and routes.
  assert.equal(analysisViewHref('#/products?at-view=published?other','product-a',view,columns),'#/products?at-view=published');
  assert.equal(analysisViewHref(initial,'other',view,columns),path+'?'+month+'=2016-01&'+origin+'=US');
  assert.equal(analysisViewHref(alias,'other',view,columns),'#trade?'+month+'=2016-01&'+origin+'=US');
  assert.equal(analysisViewHref('#/products?at-view=published?other',id,view,columns),'#/products?at-view=published');
});
