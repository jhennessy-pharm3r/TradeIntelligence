import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const repo = new URL('../', import.meta.url);
const lockPath = 'docs/parity/importdemo-runtime-lock.json';
const baselinePath = 'docs/parity/importdemo-path-disposition.md';
const reviewPath = 'docs/parity/importdemo-current-review.txt';
const outputPath = 'docs/parity/importdemo-parity-ledger.json';
const pin = 'd9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf';
const lockSha = '8536dbe8e09aa2aa502f40359196063bae24c7222eed76565b6651537efcb28b';
const baselineSha = '962f7b27cb929f021f17422b98ca226efbdfe4b65affd4318aa3fbf78498c9c6';
const asOf = '1eeb224c6c7ff0223d48bb4c5643934492176d77';
const digestPattern = /^[a-f0-9]{64}$/;
const pathPattern = /^data\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:json|geojson)$/;
const refPattern = /^(?:docs\/(?:lanes|parity)\/[\w-]+\.md|lanes\/[\w-]+\/[\w-]+\.json|scripts\/[\w-]+\.mjs|public\/data\/release\.json)$/;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = p => readFileSync(new URL(p, repo));
const counts = (xs, key) => Object.fromEntries([...new Set(xs.map(x => x[key]))].sort()
  .map(k => [k, xs.filter(x => x[key] === k).length]));
const layers = ['canonical', 'supplemental', 'reference', 'held', 'excluded'];
const relations = ['exact_key_subset', 'scoped_alternative', 'context_only', 'not_adopted'];
const verificationClasses = ['independent_source', 'release_observation', 'upstream_receipt_only', 'held', 'excluded'];
const dispositions = ['Projected subset', 'Reference only', 'Open', 'Excluded'];
const receiptScope = Object.freeze({
  originalRefusals: {
    canonicalLines: 2, attemptedGroups: 6, replayedGroups: 4,
    unrecoveredGroups: ['2014–2018', '2019–2023'],
  },
  separateLegacyReportChecks: [
    {reportedCountrySelection: ['FR', 'IE'], checkedCountryMonthBins: 240, screenedReportLines: 4014},
    {reportedCountrySelection: ['DE'], periods: '2014–2018', checkedCountryMonthBins: 60, screenedReportLines: 2360},
    {reportedCountrySelection: ['DE'], periods: '2019–2023', checkedCountryMonthBins: 60, screenedReportLines: 1752},
  ],
  shipmentDetails: {
    scope: 'upstream receipt metadata only; not observations or shipments',
    listedMonths: 130, upstreamReceiptMonths: 67, upstreamWholeZipMonths: 66, unknownMonths: 63,
    independentlyReplayedMonths: 0, independentlyAdmittedLines: 0,
  },
});

function validLabels(xs, allowed, message) {
  assert(xs.length && xs.every(x => allowed.includes(x)) && new Set(xs).size === xs.length, message);
}

export function parseReview(contents) {
  const review = new Map();
  for (const line of contents.split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const fields = line.split('|');
    assert.equal(fields.length, 7, 'Incorrect review column count');
    const [path, relation, verification, layer, references, scope, nextGate] = fields;
    assert(pathPattern.test(path) && !review.has(path), 'Invalid or duplicate review path');
    validLabels([relation], relations, 'Unknown comparison relation');
    validLabels([verification], verificationClasses, 'Unknown verification class');
    const publicationLayers = layer.split(';');
    validLabels(publicationLayers, layers, 'Unknown or duplicate publication layer');
    const repoRefs = references.split(';');
    assert(repoRefs.length && repoRefs.every(ref => refPattern.test(ref)) && new Set(repoRefs).size === repoRefs.length,
      'Invalid or duplicate repository ref');
    assert(scope.trim() && nextGate.trim(), 'Every path needs review scope and a remaining gate or limit');
    if (['excluded', 'held'].includes(verification)) {
      assert.deepEqual(publicationLayers, [verification], 'Held/excluded path cannot be a publication');
      assert.equal(relation, 'not_adopted', 'Held/excluded path must not be presented as adopted');
    } else {
      assert(publicationLayers.every(x => ['canonical','supplemental','reference'].includes(x)) && relation !== 'not_adopted',
        'Invalid representation for admitted/referenced path');
    }
    if (verification === 'upstream_receipt_only') {
      assert.deepEqual(publicationLayers, ['reference'], 'Upstream-only verification cannot be evidence in release');
      assert.equal(relation, 'context_only', 'Upstream-only verification cannot assert exact or alternative evidence');
    }
    review.set(path, {relation, verification, publicationLayers, repoRefs, scope, nextGate});
  }
  return review;
}

export function makeLedger(load = read) {
  const lockBytes = load(lockPath);
  assert.equal(sha(lockBytes), lockSha, 'Comparator lock changed; review new inputs explicitly');
  const lock = JSON.parse(lockBytes);
  assert.equal(lock.upstreamCommit, pin);
  assert.equal(lock.runtimeDataAssets, 34);
  const assets = new Map();
  for (const entry of lock.entryPoints) {
    for (const [surface, paths] of [['runtime', entry.data], ['linked', entry.linkedData]]) {
      for (const {path, bytes, sha256} of paths) {
        assert(pathPattern.test(path) && Number.isSafeInteger(bytes) && bytes > 0 && digestPattern.test(sha256));
        if (!assets.has(path)) assets.set(path, {bytes, sha256, appearances: []});
        const asset = assets.get(path);
        assert(asset.sha256 === sha256 && asset.bytes === bytes, 'Repeated path has inconsistent bytes');
        assert(!asset.appearances.some(a => a.entryPoint === entry.url && a.surface === surface), 'Duplicate entry-point path');
        asset.appearances.push({entryPoint: entry.url, surface});
      }
    }
  }
  assert.equal(assets.size, 34, 'Only 34 unique frozen runtime or linked paths belong in this ledger');
  const baseline = new Map();
  for (const [,path,status] of load(baselinePath).toString().matchAll(/^\| `(data\/[^\x60]+)` \| ([^|]+) \|/gm)) {
    assert(dispositions.includes(status.trim()) && !baseline.has(path), 'Invalid or repeated historical path');
    baseline.set(path, status.trim());
  }
  assert.equal(sha([...baseline].map(([p,d]) => p+'| '+d+' \n').join('')), baselineSha,
    'Historical dispositions changed unexpectedly');
  const review = parseReview(load(reviewPath).toString());
  const uniquePaths = [...assets.keys()].sort();
  assert.deepEqual([...baseline.keys()].sort(), uniquePaths, 'Historical dispositions must cover the locked paths');
  assert.deepEqual([...review.keys()].sort(), uniquePaths, 'Review overlay must cover every locked path exactly once');
  const rows = uniquePaths.map(path => {
    const {repoRefs, ...current} = review.get(path);
    return {path, upstreamFingerprint: assets.get(path),
      historicalDisposition: baseline.get(path),
      current: {...current, evidence: repoRefs.map(repoPath => ({repoPath, sha256: sha(load(repoPath))}))}};
  });
  const historicalCounts = counts(rows, 'historicalDisposition');
  assert.deepEqual(historicalCounts, {Excluded:3, Open:11, 'Projected subset':11, 'Reference only':9});
  const release = JSON.parse(load('public/data/release.json'));
  const c = release.tradeCoverage;
  assert.deepEqual([c.refusalGroupsAttempted,c.refusalGroupsReplayed,c.shipmentMonthsListed,
    c.shipmentMonthsWithUpstreamReceipts,c.shipmentRowsInRelease], [6,4,130,67,0], 'Trade counters changed; re-review scopes');
  assert.deepEqual(c.refusalMissing,['2014-2018','2019-2023'], 'Missing national refusal groups changed');
  assert.equal(release.claims.filter(x=>x.grain==='FDA refusal line'&&x.topic==='trade').length,2,
    'Canonical refusal count changed; do not reuse the old ledger scope');
  return {
    schemaVersion: 1, reviewedTradeIntelligenceMain: asOf,
    upstream: {repository:lock.upstreamRepo, commit:pin, lockPath, lockSha256:lockSha},
    historical: {path:baselinePath, dispositionSha256:baselineSha, counts:historicalCounts},
    scope: 'Frozen comparator paths plus a dated TradeIntelligence review; not live deployment, source coverage percentage, or release counts.',
    uniquePathCount: rows.length, reviewPath, tradeEvidenceScopes: receiptScope, paths: rows,
  };
}

export function encodeLedger(ledger) {return JSON.stringify(ledger, null, 2)+'\n';}

// Optional original-key replay. No source entities, decision keys or raw records are emitted.
export function verifyDecisionKeyCoverage(upstreamGit) {
  const lock = JSON.parse(read(lockPath));
  const loadPinned = path => {
    const fingerprint = lock.entryPoints.flatMap(e=>e.data).find(x=>x.path===path);
    assert(fingerprint, 'Decision path is not in the frozen runtime lock');
    const raw = execFileSync('git',['-C',upstreamGit,'show',pin+':'+path],{maxBuffer:1_000_000});
    assert(raw.length===fingerprint.bytes && sha(raw)===fingerprint.sha256, 'Decision bytes do not match frozen lock');
    return JSON.parse(raw).records;
  };
  const parsed = p => JSON.parse(read(p));
  const keySet = rows => {
    assert(rows.every(k=>typeof k==='string'&&/^(?:K[0-9]{6}|DEN[0-9]{6})$/i.test(k)), 'Unexpected decision key');
    const keys = new Set(rows.map(k=>k.toUpperCase()));
    assert.equal(keys.size,rows.length,'Duplicate exact decision key');
    return keys;
  };
  const kNumbers = rows => rows.map(x=>x.kNumber);
  const canonical = keySet(kNumbers(parsed('lanes/d-e-decisions/decision-receipt.json').rows));
  const supporting = keySet([
    ...kNumbers(parsed('lanes/d-i-fda-ggn-reader/runtime.json').decisions),
    ...kNumbers(parsed('lanes/d-i-fda-other-510k-reader/runtime.json').decisions),
    parsed('lanes/d-i-fda-den180017-reader/runtime.json').decision.decisionKey,
  ]);
  assert([...canonical].every(k=>!supporting.has(k)), 'Canonical and supporting counts overlap');
  const count = (source,comparison) => [...source].filter(k=>comparison.has(k)).length;
  const baseline = keySet(loadPinned('data/stago/published/510k.json').map(x=>x.record.k_number));
  const examples = keySet(loadPinned('data/stago/verified_510k_examples.json').map(x=>x.k_number));
  const coverage = rows => ({denominator:rows.size, canonical:count(rows,canonical), supporting:count(rows,supporting)});
  const aggregate = {decisionKeys:coverage(baseline), exampleKeys:coverage(examples)};
  assert.deepEqual(aggregate,{decisionKeys:{denominator:35,canonical:8,supporting:27},
    exampleKeys:{denominator:9,canonical:6,supporting:3}}, 'Review changed decision-key coverage before regenerating');
  return aggregate;
}

function main(args) {
  const [command, ...rest] = args;
  if(command==='--verify-decisions'){
    assert.equal(rest.length,1,'Use --verify-decisions with a checkout of pinned ImportDemo');
    console.log(encodeLedger(verifyDecisionKeyCoverage(rest[0])).trimEnd());
    return;
  }
  assert(!rest.length && ['--check','--write'].includes(command),
    'Use --check or --write to check or regenerate the parity ledger');
  const bytes = encodeLedger(makeLedger());
  if (command === '--write') writeFileSync(new URL(outputPath,repo),bytes);
  else assert.equal(bytes, read(outputPath).toString(), 'Committed parity ledger is stale; review inputs and regenerate');
}

if (process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])) main(process.argv.slice(2));
