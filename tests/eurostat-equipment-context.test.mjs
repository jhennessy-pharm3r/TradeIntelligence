import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import receipt from '../lanes/k-i-eu-comext-equipment/receipt.json' with {type:'json'};
import runtime from '../src/analytics/eurostat-equipment.runtime.json' with {type:'json'};
import {analyticalExport,analyticalFacets,analyticalSelection,parseAnalysisView} from '../src/analytics/analytical-table.ts';
import {eurostatEquipmentColumns as columns,eurostatEquipmentFacets as facets,eurostatEquipmentRows as rows,
  eurostatEquipmentScope as scope,eurostatEquipmentTableId as id,eurostatEquipmentContextScope} from '../src/analytics/eurostat-equipment-context.ts';

test('market reader projection matches all and only the 10 checked published cells',()=>{
  assert.deepEqual(runtime.observations,receipt.observations);
  assert.deepEqual(runtime.snapshot,{
    publisher:receipt.dataset.publisher,dataflow:receipt.dataset.dataflow,edition:receipt.dataset.version,
    structureVersion:receipt.dataset.structureVersion,sourceUpdated:receipt.dataset.dataUpdatedAsPrinted,
    retrievedOn:receipt.capturedOnUtc,reporter:receipt.scope.reporterCode,partner:receipt.scope.partnerCode,
    valueUnit:receipt.scope.valueUnit,valuation:receipt.scope.valuation,
  });
  assert.deepEqual(Object.keys(runtime).sort(),['audits','observations','snapshot']);
  assert.deepEqual(runtime.audits.map(x=>x.href),[
    receipt.provenance[0].originalUrl,receipt.provenance[1].originalUrl,receipt.reuse.methodologyUrl,receipt.reuse.termsUrl
  ]);
  assert.deepEqual(runtime.audits.map(x=>x.sha256??null),[receipt.provenance[0].sha256,receipt.provenance[1].sha256,null,null]);
  assert.equal(new Set(rows.map(x=>x.id)).size,10);
  assert.ok(rows.every(x=>x.detail===undefined && Number.isSafeInteger(x.cells.value_eur)));
});

test('local category/year facets intersect and unknown, company and US terms are not joined',()=>{
  const available=analyticalFacets(rows,facets);
  const view=hash=>parseAnalysisView(hash,id,columns,available);
  const select=hash=>analyticalSelection(rows,columns,view(hash)).filtered;
  assert.equal(select('#/trade').length,10);
  const category=new URLSearchParams({
    ['at-'+id+'-f-equipment']:JSON.stringify('Electro-cardiographs'),
    ['at-'+id+'-f-statistical_year']:'2025',
  });
  const selected=select('#/trade?'+category);
  assert.deepEqual(selected.map(x=>x.cells.value_eur),[253673523]);
  for(const q of ['Stago','FT900','EU27_2020_EXTRA','2026']){
    assert.deepEqual(select('#/trade?at-'+id+'-search='+q),[]);
  }
  const result=analyticalExport(id,scope,view('#/trade?'+category),columns,selected);
  assert.equal(result.cohort,'context');
  assert.equal(result.row_count,1);
  assert.equal(result.release_id,'ds045409-eurostat-2026-11-13');
  assert.equal(result.rows[0].detail_route,null);
  assert.equal(result.rows[0].values.value_eur,253673523);
  assert.equal(result.filters.scope.partnerAggregate,'EXT_EU27_2020');
  assert.match(result.limits,/No company, shipment/);
});

test('published evidence search and jurisdiction must never scope EU aggregate context',()=>{
  for(const [hash,expected] of [
    ['#/trade','visible'],
    ['#/trade?geo=US','visible'],
    ['#/trade?geo=FR','visible'],
    ['#/trade?country=US','jurisdiction-selected'],
    ['#/trade?country=FR','jurisdiction-selected'],
    ['#/trade?q=Tcoag','search-active'],
    ['#/trade?record=fda-refusal-line-ca5a98fe036e92e7ea23','finding-selected'],
    ['#/evidence','other-page'],
  ])assert.equal(eurostatEquipmentContextScope(parseRoute(hash)),expected,hash);
});
