import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectRollingRefusalCoverage as select,rollingRefusalCoverage as a} from '../src/fda-rolling-refusal-coverage.ts';
import release from '../public/data/release.json' with {type:'json'};
import independent from '../lanes/g-fda-2024-nov2026-rolling-refusals/independent-sql-proof.json' with {type:'json'};
import source from '../lanes/g-fda-2024-nov2026-rolling-refusals/receipt.json' with {type:'json'};
const route=(jurisdiction='',page='trade',record='')=>({q:'',jurisdiction,page,record});
test('new FDA vintage has a distinct count, date and matching existing canonical refusal',()=>{
 assert.equal(select(route()),a);
 assert.equal(select(route('US')),a);
 assert.equal(a.rows,109459);
 assert.equal(a.through,'2026-11-22');
 assert.equal(a.november,4384);
 assert.equal(a.earlierNetChange,-60);
 assert.equal(independent.throughOldOctober23CutoffInNewArchive+independent.afterOldOctober23Cutoff,a.rows);
 assert.equal(source.matched.length,1);
 assert.equal(source.rows,independent.uniqueOriginalLines);
 const canonical=release.claims.filter(c=>c.id===a.existing.key);
 assert.equal(canonical.length,1);
 assert.equal(canonical[0].date,a.existing.date);
 assert.equal(a.existing.reportedManufacturerFei,'3009022753');
});
test('new original archive disclosure is not another finding or other jurisdiction',()=>{
 for(const r of [route('IE'),route('US','organization'),route('US','trade',a.existing.key)])assert.equal(select(r),undefined);
});
