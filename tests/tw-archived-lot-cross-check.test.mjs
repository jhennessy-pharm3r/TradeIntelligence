import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const loc=new URL('../lanes/j-i-tw-archived-lot-notices-20261211/receipt.json',import.meta.url);

test('archived lots use exactly the reviewed source receipt and keep quantities separate',()=>{
 const raw=readFileSync(loc);
 assert.equal(createHash('sha256').update(raw).digest('hex'),'1d579f3766642664643fc29982fa7abcb2ff8d5fa8582b7fc50204f92e0ccbbc');
 const r=JSON.parse(raw);
 assert.equal(r.asserachrom2017.taiwanAffectedBoxes,2);
 assert.equal(r.ddi2025.taiwanAffectedUnits,373);
 assert.equal(r.asserachrom2017.germanHosted.exactLetterDate,null);
 assert.equal(r.countsAttributedOutsideTaiwan,0);
 assert.equal(r.newShipmentsInferred,0);
});
