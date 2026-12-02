import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {materialColumns,materialEvidence,materialFacets,materialRegisterHref,materialTableId} from '../src/material-evidence.ts';
import {analyticalExport,analyticalFacets,analyticalSelection,parseAnalysisView} from '../src/analytics/analytical-table.ts';

const release=JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url),'utf8'));
const route={page:'products',q:'',jurisdiction:'',record:''};
test('three exact hardware accessories produce four member observations without creating findings',()=>{
  const rows=materialEvidence(release,route);
  assert.deepEqual(rows.map(r=>[r.id,r.cells.ref,r.cells.material,r.cells.locator]),[
    ['39430-plastic','39430','Plastic','Indexed English PDF page 6'],
    ['39430-steel','39430','Steel','Indexed English PDF page 6'],
    ['00797-plastic','00797','Plastic','Indexed English PDF page 8'],
    ['00801-plastic','00801','Plastic','Indexed English PDF page 10'],
  ]);
  assert.equal(new Set(rows.map(r=>r.detail.href)).size,3);
  assert.equal(new Set(rows.map(r=>r.detail.openerKey)).size,4);
  assert.ok(rows.every(r=>r.cells.grade===null&&r.cells.document_date===null&&r.cells.source_class==='Official index only'));
  assert.deepEqual(materialEvidence(release,{...route,jurisdiction:'US'}),[]);
  assert.deepEqual(materialEvidence(release,{...route,q:'00741'}),[]);
  assert.deepEqual(materialEvidence(release,{...route,q:'00801'}).map(r=>r.id),['00801-plastic']);
  assert.deepEqual(materialEvidence(release,{...route,record:'product-vn-indexed-insert-00801'}),[]);
  assert.equal(release.claims.length,122);
});
test('rejects changed page, source access, unreviewed REF and mismatched source witness',()=>{
  const corrupt=structuredClone(release);
  const claim=corrupt.claims.find(c=>c.id==='product-vn-indexed-insert-00797');
  claim.insertScope.page=9;
  assert.equal(materialRegisterHref(claim),undefined);
  assert.equal(materialEvidence(corrupt,route).length,3);
  claim.insertScope.page=8;
  claim.relatedKey='00801';
  assert.equal(materialEvidence(corrupt,route).length,3);
  claim.relatedKey='00797';
  assert.equal(materialRegisterHref(claim),'#/products?country=VN&at-hardware-materials-f-ref=%2200797%22');
  corrupt.sources.find(s=>s.id===claim.sourceId).accessMethod='original-bytes';
  assert.deepEqual(materialEvidence(corrupt,route),[]);
});
test('typed reverse Material filters and context-limited export use exact index-backed claim locator',()=>{
  const rows=materialEvidence(release,route),scope={cohort:'supporting',grain:'hardware row',releaseId:release.releaseId,limit:'Not assessed'};
  const options=analyticalFacets(rows,materialFacets);
  const view=parseAnalysisView('#/products?at-hardware-materials-f-material=%22Steel%22',materialTableId,materialColumns,options);
  const selected=analyticalSelection(rows,materialColumns,view).filtered;
  assert.deepEqual(selected.map(r=>r.id),['39430-steel']);
  const exported=analyticalExport(materialTableId,scope,view,materialColumns,selected);
  assert.equal(exported.row_count,1);
  assert.equal(exported.rows[0].detail_route,'#/products?record=product-vn-indexed-insert-39430');
  assert.equal(exported.rows[0].values.grade,null);
});
