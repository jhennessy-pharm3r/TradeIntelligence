import assert from 'node:assert/strict';
import test from 'node:test';
import {shipmentRows,shipmentReceipt,shipmentScope,distribution,shipmentDataset,shipmentDetailHref,shipmentDetailId,columns,facets} from '../src/trade-lines/model.ts';
import {analyticalSelection,analyticalFacets,parseAnalysisView,analyticalExport} from '../src/analytics/analytical-table.ts';

test('pinned historical projection preserves actual row grain and reconciles counts',()=>{
  const rows=shipmentRows(),counts=shipmentReceipt.counts;
  assert.equal(rows.length,15496);
  assert.equal(new Set(rows.map(r=>r.id)).size,15496);
  assert.equal(rows.filter(r=>r.cells.match==='Exact manufacturer-FEI match').length,13239);
  assert.equal(rows.filter(r=>r.cells.match==='Manufacturer name review').length,2257);
  assert.equal(new Set(rows.map(r=>r.cells.memberSha256+':'+r.cells.locator.split(' / row ').at(-1))).size,15461);
  assert.equal(new Set(rows.map(r=>r.cells.entry)).size,15460);
  assert.equal(counts.archiveObservations,rows.length);
  assert.deepEqual(shipmentReceipt.unknown,['2021-07','2025-03']);
  assert.equal(new Set(rows.map(r=>r.cells.month)).size,128);
  assert.ok(rows.every(r=>r.cells.payloadOccurrences>=1&&r.cells.entryOccurrences>=1));
  assert.ok(rows.some(r=>r.cells.payloadOccurrences>1));
  assert.ok(rows.every(r=>/^https:\/\/datadashboard\.fda\.gov\/content\/sdata\/Shipment-Details-\d{4}-\d{2}\.zip$/.test(r.cells.sourceArchive)));
  assert.ok(rows.every(r=>/^[a-f0-9]{64}$/.test(r.cells.memberSha256)&&/^[a-f0-9]{64}$/.test(r.cells.archiveSha256)));
  assert.ok(rows.every(r=>!Object.hasOwn(r.cells,'reported_filer_name')));
  const witness=rows.find(r=>r.id==='FDA-STAGO-2b4deac658e6e0a9');
  assert.equal(witness.cells.entry,'234-0146097-9/1/3');
  assert.equal(witness.cells.fei,'3003565434');
  assert.equal(witness.cells.origin,'FR');
  assert.equal(witness.cells.locator,'WEEK - 1.csv / row 54649');
});
test('source jurisdiction and origin remain separate; chart and export use same filtered grain',()=>{
  assert.equal(shipmentScope('','FR').length,0);
  assert.equal(shipmentScope('','US').length,15496);
  const rows=shipmentScope('','US').map(r=>({...r,detail:{href:shipmentDetailHref('#/trade?q=private-example',r.id)}}));
  const available=analyticalFacets(rows,facets);
  const view=parseAnalysisView('#/trade?at-shipment-line-observations-f-origin=%22FR%22&at-shipment-line-observations-f-match='+encodeURIComponent(JSON.stringify('Exact manufacturer-FEI match')),shipmentDataset,columns,available);
  const {filtered}=analyticalSelection(rows,columns,view);
  assert.equal(filtered.length,11014);
  assert.deepEqual(distribution(filtered,'origin'),[{value:'FR',count:11014}]);
  assert.equal(distribution(filtered,'year').reduce((s,x)=>s+x.count,0),filtered.length);
  const exported=analyticalExport(shipmentDataset,{cohort:'supporting',grain:'Archive row',releaseId:'pinned',limit:'Not a shipment'},view,columns,filtered.slice(0,1));
  assert.equal(exported.row_count,1);
  assert.equal(exported.rows[0].detail_route,'#/trade?at-shipment-line='+filtered[0].id);
  assert.ok(!JSON.stringify(exported).includes('private-example'));
  assert.equal(shipmentDetailId(exported.rows[0].detail_route),filtered[0].id);
  assert.equal(shipmentDetailId('#/trade?at-shipment-line=arbitrary'), '');
});

test('only exact original-source checked month rows receive original check status',()=>{
  const rows=shipmentRows();
  const checked=rows.filter(r=>r.cells.sourceReplay==='Original ZIP and selected fields checked');
  assert.equal(checked.length,379);
  assert.deepEqual(distribution(checked,'month').sort((a,b)=>a.value.localeCompare(b.value)),[{value:'2021-04',count:134},{value:'2021-09',count:108},{value:'2023-02',count:38},{value:'2023-08',count:99}]);
  assert.equal(checked.filter(r=>r.cells.match==='Exact manufacturer-FEI match').length,361);
  assert.equal(checked.filter(r=>r.cells.match==='Manufacturer name review').length,18);
  assert.equal(rows.filter(r=>r.cells.sourceReplay==='Upstream-reported; original not replayed here').length,15117);
});
