import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dashboardScopeHref} from '../src/dashboard-route.ts';
import {parseRoute} from '../src/model.ts';
import {historyExportReceipt,historicalSelectionCoverage,parseHistory} from '../src/stago-history/model.ts';

test('published-evidence changes on Trade preserve conflicting archive selectors and uncovered dates',()=>{
 const figures=[
  ['#/trade?country=US&at-stago-history-origin=US?bad&at-stago-history-origin=FR','unsupported-filter'],
  ['#/trade?q=when?why&at-stago-history-month=2021-07','archive-not-covered'],
  ['#trade?at-stago-history-fei=2245451?bad','unsupported-filter'],
 ];
 for(const [from,status] of figures){
  const before=parseHistory(from);
  const after=dashboardScopeHref({...parseRoute(from),q:'FDA',jurisdiction:'FR'},from);
  assert.equal(parseRoute(after).q,'FDA');
  assert.equal(parseRoute(after).jurisdiction,'FR');
  assert.deepEqual(parseHistory(after),before);
  assert.equal(historicalSelectionCoverage(parseHistory(after),0).status,status);
  assert.equal(historyExportReceipt(parseHistory(after)),undefined);
 }
});

test('valid reviewed zero remains the same receipt, and navigation and page state rules are unchanged',()=>{
 const valid='#/trade?country=US&at-stago-history-month=2021-06&at-stago-history-origin=DE&at-trade-fda-refusals-page=2&at-trade-fda-refusals-sort=record';
 const existing=historyExportReceipt(parseHistory(valid));
 assert.equal(existing.status,'zero-in-reviewed-selection');
 const updated=dashboardScopeHref({...parseRoute(valid),q:'FDA'},valid);
 assert.deepEqual(historyExportReceipt(parseHistory(updated)),existing);
 assert.equal(updated.includes('at-trade-fda-refusals-page='),false);
 assert.equal(updated.includes('at-trade-fda-refusals-sort=record'),true);
 assert.equal(dashboardScopeHref({...parseRoute(valid),page:'evidence'},valid),'#/evidence?country=US');
 const other='#/organization?q=one?two&at-other-sort=name';
 assert.equal(dashboardScopeHref({...parseRoute(other),q:'FDA'},other),'#/organization?q=FDA');
});

test('the Trade writer restores only the six historically allowlisted keys behind a raw delimiter',()=>{
 const legacy='at-trade-fda-refusals-sort=record&at-trade-fda-refusals-direction=asc';
 const hidden='at-trade-fda-refusals-search=never&at-atlas-view=workspace&at-stago-history-unrecognized=ghost&geo=FR';
 const from='#/trade?country=US&'+legacy+'&q=when?why&at-stago-history-month=2021-07&'+hidden;
 const updated=dashboardScopeHref({...parseRoute(from),q:'FDA'},from);
 const expected='#/trade?q=FDA&country=US&'+legacy+'&at-stago-history-month=2021-07';
 assert.equal(updated,expected);
 assert.equal(historicalSelectionCoverage(parseHistory(updated),0).status,'archive-not-covered');
 assert.equal(historyExportReceipt(parseHistory(updated)),undefined);
 const earlier='#/trade?'+legacy+'&at-stago-history-origin=US?invalid&'+hidden+'&at-stago-history-origin=FR';
 const copy=dashboardScopeHref({...parseRoute(earlier),q:'FDA'},earlier);
 const values=new URLSearchParams(copy.slice(copy.indexOf('?')));
 assert.deepEqual(values.getAll('at-stago-history-origin'),['US?invalid','FR']);
 assert.equal(values.has('at-trade-fda-refusals-search'),false);
 assert.equal(values.has('at-atlas-view'),false);
 assert.equal(values.has('at-stago-history-unrecognized'),false);
 assert.equal(values.get('at-trade-fda-refusals-sort'),'record');
});
