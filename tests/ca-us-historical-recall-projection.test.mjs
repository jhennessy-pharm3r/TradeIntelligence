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

test('the supplemental cases retain two separate FDA quantity units and exact Canadian identifiers',()=>{
 const more=read('lanes/j-i-ca-us-ddi-antixa-reader/runtime.json');
 assert.deepEqual(more.map(x=>x.id),['RA-78085','RA-41243']);
 const combined=[...read('lanes/j-i-ca-us-historical-recall-reader/runtime.json'),...more];
 assert.equal(new Set(combined.map(x=>x.id)).size,combined.length);
 const fdaIds=combined.flatMap(x=>x.fda.map(f=>f.id));
 assert.equal(new Set(fdaIds).size,fdaIds.length);
 assert.equal(combined.flatMap(x=>x.fda).reduce((n,f)=>n+(f.lots??0),0),17);
 assert.deepEqual(more.map(x=>x.fda[0].event),['97596','69070']);
 assert.deepEqual(more.map(x=>x.fda[0].quantity),[{value:12740,unit:'units'},{value:514,unit:'kits'}]);
 const lots=more.flatMap(x=>x.fda.flatMap(f=>{
  const [ca]=x.canada.sourceProductRows;
  assert.equal(f.reference,ca.catalogueAsPrinted);
  assert.deepEqual(f.lotTokensAsPrinted,ca.lotTokensAsPrinted);
  assert.equal(f.lots,ca.lotTokensAsPrinted.length);
  return f.lotTokensAsPrinted.map(lot=>[f.reference,lot].join(' '));
 }));
 assert.deepEqual(lots,['00515 271382','00515 271411','00311US 112366']);
 assert.equal(more[0].canada.dateStartedLabel,'Recall date');
 assert.equal(more[0].fda[0].primaryDiAsPrinted,'03607450005158');
 assert.equal(more[1].fda[0].primaryDiAsPrinted,null);
 assert.equal(read('public/data/release.json').claims.length,122);
});

test('later FDA D-Di action shares the DI but no Canadian lots and preserves the FDA entry 7 discrepancy',()=>{
 const x=read('lanes/j-i-ddi-fda-dated-lots-reader/runtime.json');
 const earlier=read('lanes/j-i-ca-us-ddi-antixa-reader/runtime.json')[0];
 assert.equal(x.id,'Z-1585-2026');
 assert.equal(x.event,'98362');
 assert.notEqual(x.event,earlier.fda[0].event);
 assert.equal(x.di,earlier.fda[0].primaryDiAsPrinted);
 assert.equal(x.reference,earlier.fda[0].reference);
 assert.equal(new Set(x.lots.map(l=>l.id)).size,11);
 assert.equal(x.lots.reduce((n,l)=>n+l.expiryAsPrinted.length,0),12);
 assert.deepEqual(x.lots.find(l=>l.id==='273808').expiryAsPrinted,['2026-10-31','2026-12-31']);
 assert.equal(x.udiRowCount,12);
 assert.deepEqual(x.numberedLotList,['273015','273127','273275','273567','273681','273808','273995','274108','273128','273606','273805','274219']);
 assert.deepEqual(x.lotConflict,{row:7,udiLot:'273808',listedLot:'273995',udiExpiry:'2026-12-31'});
 assert.deepEqual(x.numberedLotList.filter(id=>!x.lots.some(l=>l.id===id)),['273995']);
 const earlierLots=earlier.canada.sourceProductRows[0].lotTokensAsPrinted;
 assert.ok([...x.lots.map(l=>l.id),...x.numberedLotList].every(id=>!earlierLots.includes(id)));
 assert.equal(x.quantity.us+x.quantity.outsideUs,x.quantity.total);
 assert.equal(read('public/data/release.json').claims.length,122);
});
