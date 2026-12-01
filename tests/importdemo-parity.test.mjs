import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {upstreamCommit} from '../scripts/audit-importdemo-parity.mjs';
const lock=JSON.parse(readFileSync(new URL('../docs/parity/importdemo-runtime-lock.json',import.meta.url)));
const [stago,regulated]=lock.entryPoints;
const unique=new Map(lock.entryPoints.flatMap(e=>e.data.map(r=>[r.path,r])));

test('locks both shipped ImportDemo entry points and their full runtime inventories',()=>{
  assert.equal(lock.upstreamCommit,upstreamCommit);
  assert.deepEqual([stago.html.path,regulated.html.path],['stago.html','regulated-materials.html']);
  assert.deepEqual([stago.data.length,regulated.data.length,unique.size,lock.runtimeDataAssets],[9,31,34,34]);
  assert.equal(stago.linkedData.length,2);
  for(const r of stago.linkedData)assert.ok(unique.has(r.path));
  assert.ok(regulated.logic.some(r=>r.path==='regulated-relationships.js'));
  assert.ok(regulated.logic.some(r=>r.path==='regulated-materials.js'));
});
test('tracks source-file digests rather than publishing source rows or copies',()=>{
  const artifacts=[...lock.supportingArtifacts,...lock.entryPoints.flatMap(e=>[e.html,...e.logic,...e.styles,...e.data,...e.linkedData])];
  for(const r of artifacts){
    assert.match(r.sha256,/^[0-9a-f]{64}$/);
    assert.ok(r.bytes>0);
    assert.ok(Object.keys(r).every(k=>['path','sha256','bytes','evidenceLane','upstreamCounts'].includes(k)));
    for(const n of Object.values(r.upstreamCounts??{}))assert.ok(Number.isSafeInteger(n)&&n>=0);
  }
});
test('keeps different data grains, exclusions and time coverage countable separately',()=>{
  const counts=p=>unique.get(p).upstreamCounts;
  assert.deepEqual(counts('data/stago/historical/coverage.json'),{required_periods:130,verified_months:67,missing_or_failed_months:63,whole_zip_sha256_months:66});
  assert.deepEqual(counts('data/regulated/stago_import_lines.json'),{confirmed:7679,review:1164});
  assert.deepEqual(counts('data/stago/catalogues/product_master.json'),{products:129});
  assert.deepEqual(counts('data/stago/udi/catalogue.json'),{records:162});
  assert.deepEqual(counts('data/stago/sds/index.json'),{records:118});
});
