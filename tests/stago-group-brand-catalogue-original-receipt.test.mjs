import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import seed from '../docs/audits/stago-group-brand-catalogue-seed-2026-12-04.json' with {type:'json'};
import receipt from '../docs/audits/stago-group-brand-catalogue-original-receipt-2026-12-04.json' with {type:'json'};
test('original catalogue reference receipts reconcile exact publisher-page seeds without treating membership occurrences as products',()=>{
 const bytes=readFileSync(new URL('../docs/audits/stago-group-brand-catalogue-original-receipt-2026-12-04.json',import.meta.url));
 assert.equal(createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex'),'7eaecd3f73a3634c0ea31a74827883148d82bf19');
 assert.equal(receipt.requested,158);assert.equal(receipt.matched,158);
 assert.deepEqual(receipt.sources.map(s=>[s.id,s.matchedReferences]),seed.sources.map(s=>[s.id,s.refs.length]));
 for(const s of receipt.sources){
   const p=seed.sources.find(x=>x.id===s.id);assert.equal(s.url,p.url);
   assert.match(s.sha256,/^[a-f0-9]{64}$/);assert.equal(s.status,'matched-seed');
   assert.deepEqual(s.observations.map(o=>o.reference),p.refs);
   assert.equal(new Set(p.refs).size,p.refs.length);
   for(const o of s.observations){assert.equal(o.status,'original-structure-matched');assert.ok(o.locators.length);assert.ok(o.locators.every(l=>Number.isInteger(l.htmlLine)&&l.htmlLine>0&&['li','tr'].includes(l.element)));}
 }
 assert.equal(receipt.sources[0].observations.flatMap(o=>o.locators).length,95);
});
