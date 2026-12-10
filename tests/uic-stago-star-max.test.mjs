import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

test('UIC award estimate and nine Illinois System filing references remain unjoined',()=>{
 const p=JSON.parse(readFileSync(new URL('../src/organization-procurement/uic-stago-star-max.json',import.meta.url)));
 const {award,filingRows}=p;
 assert.deepEqual([award.id,award.estimateCents,award.printedModel,award.printedInstrumentCount],['VLH421',150000000,'STAR Max',2]);
 assert.equal(new Set(filingRows.map(r=>r.id)).size,9);
 assert.equal(filingRows.length,9);
 assert.equal(filingRows.filter(r=>r.report==='FY22 Q1').length,7);
 assert.equal(filingRows.filter(r=>r.report==='FY27 Q1').length,2);
 assert.equal(filingRows[0].amountCents,award.estimateCents);
 assert.notEqual(filingRows[0].id,award.id);
 assert.deepEqual(filingRows.filter(r=>r.amountCents===24500000).map(r=>r.id),['P2167443','P3049142']);
 for(const r of filingRows){assert.ok(r.source.endsWith('#page='+r.page));assert.ok(!Object.hasOwn(r,'awardId'));}
});
