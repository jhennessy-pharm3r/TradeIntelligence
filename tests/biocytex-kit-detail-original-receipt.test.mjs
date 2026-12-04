import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
const b=fs.readFileSync(new URL('../docs/audits/biocytex-kit-detail-original-receipt-2026-12-04.json',import.meta.url));const m=JSON.parse(fs.readFileSync(new URL('../docs/audits/biocytex-kit-detail-acquisition-pin-2026-12-04.json',import.meta.url)));const j=JSON.parse(b);
test('retain byte-identical source receipt and every locator, kit exception and PDF pointer',()=>{assert.equal(createHash('sha256').update(b).digest('hex'),m.memberSha256);assert.equal(j.rows.length,91);assert.equal(new Set(j.rows.map(x=>x.ref)).size,91);assert.equal(j.kitDetails.length,17);assert.equal(j.kitDetails.filter(x=>x.exactReferenceField).length,16);assert.equal(j.kitDetails.filter(x=>x.statusFields.length).length,14);assert.equal(j.kitDetails.filter(x=>x.statusFields.includes('RUO')).length,10);assert.equal(j.kitDetails.filter(x=>x.statusFields.includes('CE')).length,4);assert.equal(new Set(j.kitDetails.flatMap(x=>x.publisherPdfPointers)).size,58);assert.equal(j.kitDetails.find(x=>x.ref==='7005').exactReferenceField,false);assert(j.kitDetails.every(x=>x.disposition.startsWith('held_')));});

const replay=JSON.parse(fs.readFileSync(new URL('../docs/audits/biocytex-kit-detail-timestamped-replay-pin-2026-12-04.json',import.meta.url)));
test('reconstruct exact timestamped original replay without modifying initial receipt',()=>{
  assert.equal(replay.priorMemberSha256,m.memberSha256);
  const utc=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  assert.match(replay.catalogueRetrievedAtUtc,utc);
  assert.deepEqual(Object.keys(replay.kitRetrievedAtUtc).sort(),j.kitDetails.map(x=>x.ref).sort());
  let prev=Date.parse(replay.catalogueRetrievedAtUtc);
  const details=j.kitDetails.map(x=>{const stamp=replay.kitRetrievedAtUtc[x.ref];assert.match(stamp,utc);assert(Date.parse(stamp)>prev);prev=Date.parse(stamp);return Object.fromEntries(Object.entries(x).flatMap(([k,v])=>k==='url'?[[k,v],['retrievedAtUtc',stamp]]:[[k,v]]));});
  const result=Object.fromEntries(Object.entries(j).flatMap(([k,v])=>k==='catalogueSha256'?[['catalogueRetrievedAtUtc',replay.catalogueRetrievedAtUtc],[k,v]]:[[k,k==='kitDetails'?details:v]]));
  assert.equal(createHash('sha256').update(JSON.stringify(result,null,2)+'\n').digest('hex'),replay.memberSha256);
});
