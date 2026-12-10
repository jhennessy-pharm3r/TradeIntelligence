import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const j=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
test('recall registry projection preserves primary and alias role without adding a canonical record',()=>{
 const d=j('lanes/j-i-stago-recall-udi-crosswalk-20261210/receipt.json');
 const p=j('lanes/j-i-stago-recall-udi-reader/runtime.json');
 const expected=d.positive.map(row=>{
  const z=row.publicRegistry;
  return {recall:row.fdaRecallRecord,model:z.versionOrModel,reference:row.catalogueAsPrinted,cataloguePage:row.cataloguePhysicalPage,
   primary:z.identifiers.find(x=>x.role==='Primary').id,unitOfUse:z.identifiers.find(x=>x.role==='Unit of Use')?.id??null,
   printedInRecall:row.relationship==='exact recall-stated primary DI',publisherVersionDate:z.publicVersionDate,labeler:z.labelerName};
 });
 assert.deepEqual(p,expected);
 assert.equal(p.length,3);assert.equal(p.filter(x=>x.printedInRecall).length,2);
 assert.equal(new Set(p.map(x=>x.primary)).size,3);
 assert.equal(p.filter(x=>x.unitOfUse).length,1);
 assert.ok(!JSON.stringify(p).includes('03607450005943'));
 assert.equal(j('public/data/release.json').claims.length,122);
});
