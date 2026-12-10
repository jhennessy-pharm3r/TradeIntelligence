import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
test('historical bilateral recall reader projects only exact qualified source keys and one product-only match',()=>{
 const p=read('lanes/j-i-ca-us-historical-recalls-20261210/receipt.json');
 const shown=read('lanes/j-i-ca-us-historical-recall-reader/runtime.json');
 assert.deepEqual(shown,p.canadianNotices.map(({id,publisherUrl,hazardClass,dateStarted,datePosted,sourceProductRows})=>{
  const matches=[...p.qualifiedComparisons.filter(r=>r.canada===id),...p.negativeOrPartial.filter(r=>r.canada===id&&r.us==='Z-1699-2020')];
  return {id,canada:{url:publisherUrl,hazardClass,dateStarted,datePosted,sourceProductRows},
   fda:matches.map(r=>{const s=p.fdaProductRecords.find(x=>x.id===r.us);
    return {id:s.id,event:s.fdaEventId,url:s.publisherUrl,reference:s.catalogueAsPrinted,hazardClass:s.hazardClass,dates:s.dateBySourceField,lots:r.exactUniqueLots??null};})};
 }));
 assert.equal(shown.length,3);
 assert.equal(shown.flatMap(x=>x.fda).reduce((a,b)=>a+(b.lots??0),0),14);
 assert.ok(!JSON.stringify(shown).includes('Z-0611-2019'));
 assert.equal(read('public/data/release.json').claims.length,122);
});
