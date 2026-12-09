import test from 'node:test';
import assert from 'node:assert/strict';
import receipt from '../lanes/destiny-max-name-overlap-20261208/receipt.json' with {type:'json'};
import br from '../lanes/d-j-br-anvisa-holder-equipment/other-registrations.json' with {type:'json'};
import {parseRoute} from '../src/model.ts';
import {destinyNameOverlap as v,selectDestinyNames as find} from '../src/destiny-max-name-overlap.ts';
test('exact original FDA name overlaps are seven distinct Brazil keys, not identities',()=>{
 assert.equal(receipt.sourceScope,'review-name-only');
 assert.deepEqual(v.rows,receipt.rows);
 assert.equal(new Set(v.rows.map(x=>x.brId)).size,7);
 for(const x of v.rows)assert.equal(br.registrations.find(y=>y.key===x.brId).label,x.brName);
 assert.deepEqual(find(parseRoute('#/products?q=81457600018&country=BR')).map(x=>x.brId),['81457600018']);
 assert.equal(find(parseRoute('#/regulation?q=K083896&country=US')).length,7);
 for(const h of ['#/products?q=Destiny+Plus','#/products?q=81457600019&country=BR','#/products?q=TriniCLOT+aPTT+HS','#/products?q=K083896&country=CA','#/trade?q=K083896'])assert.equal(find(parseRoute(h)),undefined);
});
