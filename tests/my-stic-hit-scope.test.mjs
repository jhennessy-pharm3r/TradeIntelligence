import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectMalaysiaSticHit as select} from '../src/my-stic-hit-scope.ts';
const r=(page='products',q='01058',jurisdiction='MY',record='')=>({page,q,jurisdiction,record});
test('Malaysia STic kits and control route to distinct entries and retain null identifiers',()=>{
 const family=select(r())[0],qc=select(r('regulation','01513'))[0];
 assert.equal(family.id,'IVDC3751823-141664');
 assert.equal(family.authorizedRepresentative,'ALL EIGHTS (M) SDN BHD');
 assert.deepEqual(family.rows.map(x=>x.ref),['01058','01059',null,null]);
 assert.deepEqual([family.from,family.through],['2023-07-21','2028-07-20']);
 assert.equal(qc.id,'IVDC6714324-164267');
 assert.deepEqual(qc.rows.map(x=>x.ref),['01513']);
 assert.deepEqual(select(r('products','STic Expert HIT')).map(x=>x.id),[family.id,qc.id]);
 assert.deepEqual(select(r('products','STic Expert HIT','')),[]);
 for(const x of [r('trade'),r('partners'),r('organization'),r('products','01058','BR'),r('products','HIT'),r('regulation','01513','MY','detail')])assert.deepEqual(select(x),[]);
});
