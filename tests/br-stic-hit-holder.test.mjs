import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectBrazilSticHitHolder as select} from '../src/br-stic-hit-holder.ts';
const r=(page='products',q='01058',jurisdiction='BR',record='')=>({page,q,jurisdiction,record});
test('two Stago catalogue sizes link to one VR Medical registration and one named maker',()=>{
 const record=select(r());
 assert.equal(record.id,'80102512121');
 assert.equal(record.process,'25351.179101/2018-91');
 assert.match(record.holder,/^VR Medical/);
 assert.equal(record.manufacturer,'Milenia Biotec GmbH');
 assert.deepEqual(record.packs.map(({ref,tests})=>[ref,tests]),[['01058',5],['01059',20]]);
 assert.equal(record.registry.distinctStatusField,false);
 assert.equal(record.catalogues.length,2);
 assert.notEqual(record.catalogues[0].sha256,record.catalogues[1].sha256);
 for(const candidate of [r('regulation','01059'),r('products','STic Expert® HIT',''),r('products',record.id),r('products',record.process)])assert.equal(select(candidate),record);
 for(const falseMatch of [r('trade'),r('organization'),r('partners'),r('evidence'),r('products','HIT'),r('products','01513'),r('products',record.holderCnpj),r('products','01058','AU'),r('products','01058','BR','other-record')])assert.equal(select(falseMatch),null);
});
