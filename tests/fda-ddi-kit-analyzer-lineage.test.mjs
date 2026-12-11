import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const json=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url)));

test('1997 test kit references the same two historical analyzers, as a distinct dated relationship',()=>{
 const kit=json('lanes/d-i-legacy-ddi-kit-analyzers-reader/runtime.json');
 const label=json('lanes/j-i-ddi-510k-recall-lineage-reader/runtime.json');
 const legacy=json('lanes/d-i-fda-legacy-analyzer-reader/runtime.json');
 assert.equal(kit.kitDecision,label.historicalDecision.id);
 assert.equal(kit.physicalPdfPage,4);
 assert.match(kit.filedSource,/K964728\.pdf#page=4$/);
 assert.deepEqual(kit.analyzers.map(a=>[a.id,a.decisionDate]),[['K942117','1995-02-01'],['K961579','1996-07-10']]);
 assert.ok(kit.analyzers.every(a=>a.decisionDate<label.historicalDecision.date));
 const references=id=>legacy.filter(f=>f.analyzers.some(a=>a.id===id)).map(f=>f.id);
 assert.deepEqual(references('K942117'),['K962674','K964718']);
 assert.deepEqual(references('K961579'),['K964718']);
 assert.ok(legacy.every(f=>f.id!==kit.kitDecision));
 assert.equal(json('public/data/release.json').claims.length,122);
});
