import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {ikemSthemoCase,selectIkemSthemo} from '../src/organization-procurement/czech-ikem-sthemo.ts';

test('IKEM keeps one exact analyzer obligation apart from the supplies value and disputed unqualified REF',()=>{
 const s=hash=>selectIkemSthemo(parseRoute(hash));
 for(const q of ['IKEM','sthemO 301','DG-59018','31927348','29888888','31927352']){
  assert.equal(s('#/products?country=CZ&q='+encodeURIComponent(q)),ikemSthemoCase);
 }
 assert.equal(s('#/organization?country=CZ'),ikemSthemoCase);
 assert.equal(ikemSthemoCase.instrument.analyzerCount,1);
 assert.equal(ikemSthemoCase.instrument.exclVat,1950000);
 assert.equal(ikemSthemoCase.supplies.exclVat,11500000);
 assert.notEqual(ikemSthemoCase.instrument.nativeId,ikemSthemoCase.supplies.nativeId);
 for(const hash of ['#/products?q=59018','#/products?q=59032','#/products?q=sthemO+201','#/products?q=03607450590180',
  '#/products?country=CH&q=DG-59018','#/trade?country=CZ&q=IKEM','#/products?country=CZ&q=IKEM&record=unknown']){
  assert.equal(s(hash),null,hash);
 }
});
