import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const raw=readFileSync(new URL('../lanes/j-i-fr-stago-decp-award-scope/original-receipt-narrow.json',import.meta.url),'utf8');
const r=JSON.parse(raw);
test('Official France register preserves buyer/contract keys and excludes nonconforming records',()=>{
 const key=a=>a.buyerIdentifier+' '+a.contractId;
 assert.equal(r.exactHolderSiret,'30515140900136');
 assert.equal(r.searchedEstablishmentIds.length,13);
 assert.equal(r.administrativeRecords.length,61);
 assert.equal(new Set(r.administrativeRecords.map(key)).size,61);
 assert.equal(new Set(r.administrativeRecords.map(a=>a.buyerIdentifier)).size,17);
 assert.equal(r.administrativeRecords.reduce((n,a)=>n+a.reportedRows.length,0),64);
 assert.equal(r.excludedKeys.reduce((n,a)=>n+a.rows,0),5);
 assert.equal(r.excludedKeys.length,3);
 assert.ok(r.excludedKeys.every(a=>!r.administrativeRecords.some(i=>key(i)===key(a))));
 const entry=r.administrativeRecords.find(a=>key(a)==='13000222300027 20259179000000');
 assert.deepEqual(entry.reportedRows.map(a=>[a.reportedAmountCents,a.modificationId]),[[76000000,null],[77200000,'1']]);
 for(const id of ['2024F10712','2024F11451']){
  const selected=r.administrativeRecords.find(a=>key(a)==='13000501000033 '+id);
  assert.equal(selected.reportedRows.length,2);
  assert.ok(selected.reportedRows.every(a=>a.modificationId===null));
  assert.match(selected.scopeNote,/Conflicting amounts/);
 }
 assert.doesNotMatch(raw,/e-mail|phone|address|serial|https?:\/\//i);
});

const earlier=JSON.parse(readFileSync(new URL('../lanes/j-i-fr-stago-decp-award-scope/legacy-receipt-narrow.json',import.meta.url),'utf8'));
test('Earlier DECP schema has 18 keys and no exact overlap with the later schema',()=>{
 const keys=new Set(r.administrativeRecords.map(a=>a.buyerIdentifier+' '+a.contractId));
 assert.equal(earlier.administrativeRecords.length,18);
 assert.ok(earlier.administrativeRecords.every(a=>!keys.has(a.buyerIdentifier+' '+a.contractId)));
 const nimes=earlier.administrativeRecords.find(a=>a.buyerIdentifier==='26300003600032'&&a.contractId==='20192019F0639100');
 assert.match(nimes.scopeNote,/Stago GENESIA/);
 assert.equal(nimes.reportedRows[0].reportedAmountCents,52000000);
 assert.equal(nimes.reportedRows[0].notified,'2019-03-04');
 assert.match(earlier.administrativeRecords.find(a=>a.contractId==='2022701301').scopeNote,/separately lists €180,000/);
});

const related=JSON.parse(readFileSync(new URL('../lanes/j-i-fr-stago-decp-award-scope/related-holder-receipt.json',import.meta.url),'utf8'));
test('BioCare co-holders match four existing keys without duplicating the prior reader',()=>{
 const key=a=>a.buyerIdentifier+' '+a.contractId;
 const keys=new Set(r.administrativeRecords.map(key));
 assert.equal(related.biocareSharedBuyerAwardKeys.length,4);
 assert.ok(related.biocareSharedBuyerAwardKeys.every(a=>keys.has(key(a))&&a.holderSlots[1].siret==='84102571100018'));
 assert.deepEqual(related.biocareSeparateExistingReader.map(a=>a.contractId),['2026F00222']);
 assert.equal(related.biocareSeparatePotentialAdditions.length,2);
 assert.ok(related.biocareSeparatePotentialAdditions.every(a=>!keys.has(key(a))));
 assert.equal(related.biocytexExactMatches,0);
});
