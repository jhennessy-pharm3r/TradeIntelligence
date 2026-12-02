import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {canadaCatalogueModule} from '../src/ca-catalogue-module.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';

const root=new URL('../',import.meta.url);
const load=path=>JSON.parse(readFileSync(new URL(path,root)));
const receipt=load('lanes/d-i-ca-catalogue-module/receipt.json');
const release=validateRelease(load('public/data/release.json'));
const ref='87509';
const scope=parseRoute('#/products?q='+ref);
const rows=selectClaims(release,scope);

test('one exact bibliography references the reviewed original without replacing the two established findings',()=>{
  assert.deepEqual(rows.map(r=>r.id).sort(),receipt.comparison.admitted.priorClaimsForRef);
  const extra=canadaCatalogueModule(scope,ref,rows);
  assert.deepEqual(extra.row,receipt.row);
  assert.equal(extra.source.sha256,receipt.source.sha256);
  assert.equal(extra.source.printedEditionDateVerified,null);
  assert.equal(extra.comparatorPages,29);
  assert.equal(extra.source.physicalPages,55);
  const exported=evidenceExportRows(release,parseRoute('#/evidence?q='+ref));
  assert.equal(exported.length,2);
  assert.ok(!JSON.stringify(exported).includes(receipt.source.sha256));
});

test('bibliography is isolated to exact all-country Products search and matching original claim anchors',()=>{
  for(const hash of ['#/products','#/products?q=8750','#/products?q=87508','#/products?q=Instrument+Transfer+Module',
    '#/products?q=87509&country=CA','#/products?q=87509&country=US',
    '#/products?q=87509&record=product-catalogue-order-2025-87509','#/evidence?q=87509','#/trade?q=87509'])
    assert.equal(canadaCatalogueModule(parseRoute(hash),ref,rows),undefined,hash);
  assert.equal(canadaCatalogueModule(scope,'87508',rows),undefined);
  assert.equal(canadaCatalogueModule(scope,ref,[rows[0]]),undefined);
  assert.equal(canadaCatalogueModule(scope,ref,rows.map(r=>({...r,jurisdiction:'CA'}))),undefined);
});
