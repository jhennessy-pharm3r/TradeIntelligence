import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {mhraRoleView} from '../src/mhra-stago-role-reader.ts';
const check=hash=>mhraRoleView(parseRoute(hash));
test('UK PARD roles preserve exact bounded regulatory observations',()=>{
 const v=check('#/regulation?country=GB');
 assert.deepEqual([v.mode,v.rows.length,v.deviceGroupRows,v.nestedBrandNameRegistrationRows],['reader',4,130,256]);
 assert.deepEqual(v.rows.filter(r=>r.responsiblePersonRegistryId===43725).map(r=>r.registryManufacturerId),[49472,50493,55622]);
 assert.equal(check('#/regulation?country=GB&q=HemoSonics').rows[0].responsiblePerson,'QbD RepS UK Ltd.');
 assert.equal(check('#/regulation?country=GB&q=27984').rows.length,1);
 assert.equal(check('#/regulation?q=BioCytex').mode,'entry');
});
test('UK PARD rows do not leak into another jurisdiction, broad product matches, detail routes, or exports',()=>{
 for(const route of ['#/regulation','#/regulation?country=US&q=HemoSonics','#/regulation?country=GB&q=Quantra',
 '#/regulation?country=GB&q=4947','#/regulation?country=GB&q=49472&record=1','#/products?country=GB&q=HemoSonics','#/trade?country=GB&q=BioCytex'])
   assert.equal(check(route),null,route);
});
