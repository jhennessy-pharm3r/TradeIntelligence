import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {encodeLedger, makeLedger, parseReview} from '../scripts/build-importdemo-parity-ledger.mjs';

const base = new URL('../', import.meta.url);
const load = p => readFileSync(new URL(p,base));
const overlay = 'docs/parity/importdemo-current-review.txt';
const baseline = 'docs/parity/importdemo-path-disposition.md';
const byOverlay = f => p => p === overlay ? Buffer.from(f(load(p).toString())) : load(p);

test('living ledger regenerates byte-for-byte; every historic comparator path remains distinct', () => {
  const ledger = makeLedger();
  assert.equal(encodeLedger(ledger), load('docs/parity/importdemo-parity-ledger.json').toString());
  assert.equal(ledger.uniquePathCount,34);
  assert.equal(new Set(ledger.paths.map(r=>r.path)).size,34);
  assert.deepEqual(ledger.historical.counts,{Excluded:3,Open:11,'Projected subset':11,'Reference only':9});
  const udi = ledger.paths.find(x=>x.path==='data/stago/udi/catalogue.json');
  assert.equal(udi.upstreamFingerprint.appearances.length,3,'Shared path stays one row across multiple surfaces');
  assert.deepEqual(udi.current.publicationLayers,['canonical','supplemental']);
  assert.match(udi.current.scope,/17 exact DI and public record-key pairs of 162/);
  const map=ledger.paths.find(x=>x.path.startsWith('data/geo/'));
  assert.equal(map.historicalDisposition,'Open');
  assert.equal(map.current.relation,'scoped_alternative');
  assert.equal(ledger.paths.filter(r=>r.current.verification==='excluded').length,3);
});

test('Shipment Details receipt and refusal coverage cannot be conflated or imply activity', () => {
  const ledger = makeLedger();
  const t = ledger.tradeEvidenceScopes;
  assert.equal(t.shipmentDetails.upstreamReceiptMonths+t.shipmentDetails.unknownMonths,130);
  assert.equal(t.shipmentDetails.independentlyAdmittedLines,0);
  assert.equal(t.shipmentDetails.independentlyReplayedMonths,0);
  assert.deepEqual(t.separateLegacyReportChecks.map(r=>r.checkedCountryMonthBins),[240,60,60]);
  assert.equal(t.originalRefusals.replayedGroups,4);
  assert.equal(t.originalRefusals.canonicalLines,2);
  assert.equal(t.originalRefusals.unrecoveredGroups.length,2);
  const coverage=ledger.paths.find(r=>r.path==='data/stago/historical/coverage.json').current;
  assert.equal(coverage.verification,'upstream_receipt_only');
  assert.deepEqual(coverage.publicationLayers,['reference']);
});

test('fails closed on duplicate, missing or extra review paths, repromotion and rewritten baseline', () => {
  const sample = load(overlay).toString().split('\n').find(l=>l.startsWith('data/'));
  assert.throws(()=>makeLedger(byOverlay(s=>s+'\n'+sample)),/duplicate review path/);
  assert.throws(()=>makeLedger(byOverlay(s=>s.replace(sample,'').replace(/^\n/m,''))),/must cover every locked path/);
  assert.throws(()=>makeLedger(byOverlay(s=>s+'\n'+sample.replace(/^data\/[^|]+/,'data/unlocked.json'))),/must cover every locked path/);
  assert.throws(()=>parseReview('data/x.json|context_only|upstream_receipt_only|canonical|public/data/release.json|Scope|Gate'),
    /cannot be evidence in release/);
  assert.throws(()=>parseReview('data/x.json|not_adopted|held|canonical|public/data/release.json|Scope|Gate'),/cannot be a publication/);
  assert.throws(()=>parseReview('data/x.json|context_only|independent_source|reference|../outside.md|Scope|Gate'),
    /Invalid or duplicate repository ref/);
  assert.throws(()=>makeLedger(p=>p===baseline?Buffer.from(load(p).toString().replace('| Open |','| Reference only |')):load(p)),
    /Historical dispositions changed/);
});
