import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {summaryFor} from '../scripts/reconcile-stago-product-identities.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const ledger=read('docs/parity/stago-product-identity-reconciliation.json'),summary=read('src/stago-product-identity-coverage.runtime.json');
test('exact pinned device and decision source keys have single dispositions and correct independent grains',()=>{
 assert.equal(ledger.records.length,197);assert.equal(new Set(ledger.records.map(x=>x.sourceKey)).size,197);
 assert.deepEqual(ledger.counts,{"udiSourcePairs":162,"udiCanonical":11,"udiSupporting":7,"udiHeld":144,"decisionSourceRows":35,"decisionCanonical510k":8,"decisionSupporting510k":26,"decisionSupportingDeNovo":1,"decisionHeld":0,"decisionPartyCaseDifferences":1,"decisionPartyOtherDifferences":0});
 for(const x of ledger.records){if(x.disposition==='held-original-source-review'){assert.equal(x.targetRecord,null);continue;}assert.equal(x.disposition,'accepted-existing-verified-reader');assert(x.targetRecord?.route.startsWith('#/products?q='));assert.equal(x.targetRecord.blob.length,40);}
 const d=ledger.records.filter(x=>x.sourceKind==='decision');assert.equal(d.filter(x=>x.pathway==='De Novo').length,1);assert.equal(d.find(x=>x.pathway==='De Novo').decisionKey,'DEN180017');
 assert.deepEqual(summaryFor(ledger),summary);assert(!JSON.stringify(summary).includes('publicRecordKey'));assert(!JSON.stringify(summary).includes('deviceIdentifier'));
});
