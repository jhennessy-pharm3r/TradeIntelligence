import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const [legacy, ...extra] = process.argv.slice(2);
assert(legacy && extra.length === 0, 'Usage: node scripts/audit-importdemo-udi-parity.mjs <ImportDemo Git checkout>');
const lock = read('../docs/parity/importdemo-runtime-lock.json');
const legacyCommit = lock.upstreamCommit;
assert.match(legacyCommit, /^[a-f0-9]{40}$/);
const legacyPath = 'data/stago/udi/catalogue.json';
const locked = lock.entryPoints.flatMap(e => e.data).filter(d => d.path === legacyPath);
assert(locked.length > 0, 'Legacy UDI path is not locked');
const bytes = execFileSync('git', ['-C', legacy, 'show', `${legacyCommit}:${legacyPath}`]);
const digest = createHash('sha256').update(bytes).digest('hex');
assert(locked.every(d => d.bytes === bytes.length && d.sha256 === digest), 'Legacy UDI lock does not match source bytes');

const legacyDocument = JSON.parse(bytes);
const release = read('../public/data/release.json');
const destiny = read('../lanes/d-i-accessgudid-destiny/receipt.json');
const extraEquipment = read('../src/accessgudid-tcoag-equipment.runtime.json');
const analyzerAndSoftware = read('../src/accessgudid-analyzer-software.runtime.json');
const exactReviewedInstrument = read('../src/accessgudid-stago-instrument.runtime.json');
const legacyPairs = keyOrdinals(legacyDocument.records.map(r => [r.device_identifier, r.public_device_record_key]));
assert.equal(legacyPairs.size, legacyDocument.matched_distinct_record_keys);
const canonical = keyOrdinals(release.claims.filter(r => r.udiScope).map(r => {
  assert(typeof r.originalId === 'string' && r.originalId, 'Missing canonical published DI');
  assert.equal(r.id, `gudid-${r.originalId}`, 'Canonical UDI route id disagrees with published DI');
  return [r.originalId, r.udiScope.publicRecordKey];
}));
const supporting = keyOrdinals([destiny, ...extraEquipment, ...analyzerAndSoftware, exactReviewedInstrument].map(({identity: r}) => [
  r.primaryDi, r.publicDeviceRecordKey,
]));
// No separate count for the same FDA record appearing in multiple reader surfaces.
assert([...canonical.keys()].every(k => !supporting.has(k)), 'Canonical and supplemental labels overlap');
console.log(JSON.stringify({
  legacyCommit, legacyPath, indexedRecordPairs: legacyPairs.size,
  canonical: compare(canonical), supporting: compare(supporting),
}, null, 2));

function compare(pairs) {
  return {
    readerPairs: pairs.size,
    matchingLegacyOrdinals: [...pairs.keys()].filter(k => legacyPairs.has(k))
      .map(k => legacyPairs.get(k)).sort((a,b) => a-b),
  };
}
function read(relative) {
  return JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8'));
}
function keyOrdinals(rows) {
  const result = new Map();
  rows.forEach(([di, key], i) => {
    assert(typeof di === 'string' && di && typeof key === 'string' && key, 'Missing exact DI or public record key');
    const pair = JSON.stringify([di, key]);
    assert(!result.has(pair), 'Duplicate exact DI + public record-key pair');
    result.set(pair, i+1);
  });
  return result;
}
