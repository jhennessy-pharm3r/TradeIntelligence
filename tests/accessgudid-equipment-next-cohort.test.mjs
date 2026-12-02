import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const look='https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json';
const receipt=load('../lanes/d-i-accessgudid-equipment/receipt.json');
const release=load('../public/data/release.json');

test('four distinct verified equipment tuples carry identity and official date metadata only',()=>{
  assert.deepEqual(Object.keys(receipt),['schemaVersion','jurisdiction','capturedOnUtc','publisher','references','discovery','records']);
  assert.equal(receipt.discovery.candidateRowsInPinnedIndex,162);
  const rows=receipt.records;
  assert.deepEqual(rows.map(r=>r.upstreamRecordOrdinal),[28,30,31,34]);
  assert.deepEqual(rows.map(r=>[
    r.identity.primaryDi,r.identity.brand,r.identity.versionModelNumber,r.identity.catalogNumber,
    r.identity.devicePublishDate,r.identity.publicVersionDate,r.identity.publicVersionNumber,
  ]),[
    ['03607450589900','STA Compact Max®','58990',null,'2016-09-15','2024-01-22',5],
    ['03607450590265','STA R Max®','59026',null,'2018-10-30','2023-08-02',3],
    ['03607450590135','STA R Max®','59013',null,'2016-09-15','2022-09-16',4],
    ['03607450581041','STA Satellite®','58104',null,'2016-09-15','2022-09-16',4],
  ]);
  assert.equal(new Set(rows.map(r=>r.identity.primaryDi)).size,4);
  assert.equal(new Set(rows.map(r=>r.identity.publicDeviceRecordKey)).size,4);
  for(const r of rows){
    assert.deepEqual(Object.keys(r),['upstreamRecordOrdinal','identity','captures']);
    assert.deepEqual(Object.keys(r.identity),[
      'primaryDi','issuingAgency','publicDeviceRecordKey','reportedLabeler','brand','versionModelNumber','catalogNumber',
      'devicePublishDate','publicVersionDate','publicVersionNumber',
    ]);
    assert.equal(r.identity.issuingAgency,'GS1');
    assert.equal(r.identity.reportedLabeler,'DIAGNOSTICA STAGO');
  }
});

test('eight selector-specific pins bind exact original bytes and never alter canonical data',()=>{
  let bytes=0;
  for(const {identity:{primaryDi:di,publicDeviceRecordKey:key},captures} of receipt.records){
    assert.deepEqual(Object.keys(captures),['di','record_key']);
    assert.equal(captures.di.bytes,captures.record_key.bytes);
    assert.equal(captures.di.sha256,captures.record_key.sha256);
    for(const [selector,id] of [['di',di],['record_key',key]]){
      const pin=captures[selector];
      assert.deepEqual(Object.keys(pin),['url','bytes','sha256']);
      assert.equal(pin.url,`${look}?${selector}=${id}`);
      assert.match(pin.sha256,/^[0-9a-f]{64}$/);
      assert.ok(Number.isSafeInteger(pin.bytes)&&pin.bytes>0);
      bytes+=pin.bytes;
      assert.ok(!release.sources.some(s=>s.url===pin.url||s.sha256===pin.sha256));
    }
    assert.ok(!release.claims.some(c=>c.originalId===di||c.udiScope?.publicRecordKey===key));
  }
  assert.equal(bytes,21682);
});
