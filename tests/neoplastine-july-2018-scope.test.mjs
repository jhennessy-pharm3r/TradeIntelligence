import assert from 'node:assert/strict';
import test from 'node:test';
import {selectNeoJuly2018 as select,neoJuly2018 as evidence} from '../src/neoplastine-july-2018-scope.ts';
const p=(q,jurisdiction='',page='products',record='')=>select({q,jurisdiction,page,record});
test('Néoplastine July 2018 exposes the separate exact evidence scopes',()=>{
 assert.deepEqual(p('RA-67412'),{canada:true,us:false,usCi:false,worldwide:false,denmark:false,singapore:false});
 assert.deepEqual(p('STA - Néoplastine CI Plus','SG'),{canada:false,us:false,usCi:false,worldwide:true,denmark:false,singapore:true});
 assert.equal(p('252450').us,false);
 assert.equal(p('Z-2993-2018').us,true);
 assert.equal(p('00667').canada,true);
 assert.deepEqual(p('Z-2994-2018','US'),{canada:false,us:false,usCi:true,worldwide:false,denmark:false,singapore:false});
 assert.equal(p('80826','US').usCi,true);
 for(const args of [['00666','CA'],['2018073096','SG'],['600:41/01-137/18/01_59','DK'],['251231(RX)'],['00667','GB'],['00667','','trade'],['00667','','products','unrelated-record'],['RA-67412','US']])assert.equal(p(...args),null);
 assert.equal(evidence.canada.reportedCanadaQuantity,null);
 assert.equal(evidence.us.recordQuantityInCommerceKits,24043);
 assert.equal(evidence.us.exactLotAndExpiryMatches,13);
});
