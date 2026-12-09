import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {qLabsFacts,selectQLabsMarketScope} from '../src/qlabs-market-source-scope.ts';

test('Malaysia record and dated ANZ brochure retain separate roles and reference scope',()=>{
 const get=(q,c='')=>selectQLabsMarketScope(parseRoute('#/products?q='+encodeURIComponent(q)+(c?'&country='+c:'')));
 const both=get('qLabs® FIB');
 assert.deepEqual(both.my.rows.map(r=>r.ref),['Q-3 Plus','QS-18 Pro','QS-18-CLN','QS-18-CLP']);
 assert.equal(both.brochure.distributor,'Diagnostica Stago Pty Ltd');
 assert.equal(both.my.representative,'AMD Solutions Sdn Bhd');
 assert.equal(both.brochure.rows.length,5);
 assert.equal(get('IVDC6458323-151135').brochure,undefined);
 assert.equal(get('MBI92','AU').my,undefined);
 assert.deepEqual(get('MBI92','MY').my.rows,[]);
 assert.equal(get('QS-18-CLN','NZ').brochure.rows[0].ref,'QS-18-CLN');
 assert.equal(get('QS-18-CLN','US'),undefined);
 assert.equal(selectQLabsMarketScope(parseRoute('#/trade?q=qLabs+FIB&country=MY')),undefined);
 assert.equal('australia' in qLabsFacts,false);
});
