import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isSplitProfile, assertAssetInventory, verifySplitIndex } from './asset-profiles.mjs';

const PUBLIC_URL = 'https://jhennessy-pharm3r.github.io/TradeIntelligence/';
const SHA = /^[a-f0-9]{64}$/;
const COMMIT = /^[a-f0-9]{40}$/;
const RELEASE = /^[a-z0-9][a-z0-9-]{0,127}$/;
const UA = 'Pharm3r Trade Intelligence deployment verifier';
const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const exactKeys = (object, keys) => isObject(object) && Object.keys(object).length === keys.length &&
  keys.every(k => Object.hasOwn(object, k));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const isText = (x, re) => typeof x === 'string' && re.test(x);
const main = { html: ['text/html'], js: ['text/javascript', 'application/javascript'],
  css: ['text/css'], json: ['application/json'] };
const LIMIT = { metadata: 128 * 1024, asset: 16 * 1024 * 1024 };

function projectBase(url, allowLocal) {
  const base = new URL(url);
  if (base.username || base.password || base.search || base.hash || !base.pathname.endsWith('/')) {
    throw Error('Base URL must be a directory URL ending in /, without credentials, query or fragment');
  }
  if (base.href === PUBLIC_URL) return base;
  if (allowLocal && base.protocol === 'http:' &&
      ['127.0.0.1', '[::1]'].includes(base.hostname)) return base;
  throw Error('Use this project’s GitHub Pages URL, or explicit --allow-local with an HTTP loopback URL');
}

async function fetchBytes(base, path, mime, maxBytes, timeoutMs) {
  const label = path || 'site root';
  const url = new URL(path, base);
  let response;
  try {
    response = await fetch(url, {
      redirect: 'manual', signal: AbortSignal.timeout(timeoutMs),
      headers: { 'User-Agent': UA, 'Cache-Control': 'no-cache', 'Accept-Encoding': 'identity' },
    });
  } catch (err) {
    throw Error(label + ': request failed', { cause: err });
  }
  if (response.status !== 200) {
    await response.body?.cancel();
    throw Error(label + ': HTTP ' + response.status + ' (expected 200; redirects are not followed)');
  }
  const contentType = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (!main[mime].includes(contentType)) {
    await response.body?.cancel();
    throw Error(label + ': unexpected Content-Type ' + (contentType || '(missing)'));
  }
  if (!response.body) throw Error(label + ': response has no body');
  const reader = response.body.getReader();
  const chunks = [];
  let n = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.byteLength;
      if (n > maxBytes) {
        await reader.cancel();
        throw Error(label + ': response exceeds byte cap');
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks, n);
}

function json(bytes, name) {
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch (err) { throw Error(name + ': expected UTF-8 JSON', { cause: err }); }
}

function references(index, attribute) {
  const tag = attribute === 'src' ? 'script' : 'link';
  return [...index.matchAll(new RegExp('<' + tag + '\\b[^>]*\\s' + attribute + '\\s*=\\s*["\\\']([^"\\\']+)["\\\'][^>]*>', 'gi'))].map(m => m[1]);
}

export async function verifyDemo({
  url = PUBLIC_URL, sourceCommit, releaseId, manifestSha256, allowLocal = false, timeoutMs = 12_000,
}) {
  if (!isText(sourceCommit, COMMIT) || !isText(releaseId, RELEASE) || !isText(manifestSha256, SHA)) {
    throw Error('Expected source commit, release ID and independently obtained build manifest SHA-256 are required');
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 120_000) throw Error('Invalid timeout');
  const base = projectBase(url, allowLocal);
  const files = new Map();
  const read = (p, type, cap = LIMIT.metadata) => fetchBytes(base, p, type, cap, timeoutMs);
  const deploymentBytes = await read('deployment.json', 'json');
  const deployment = json(deploymentBytes, 'deployment.json');
  const fields = ['channel', 'source_commit', 'demonstration_release', 'build_manifest_sha256'];
  const hasRequestMarker = isObject(deployment) && Object.hasOwn(deployment, 'deployment_request');
  if (!exactKeys(deployment, hasRequestMarker ? [...fields, 'deployment_request'] : fields) ||
      (hasRequestMarker && deployment.deployment_request !== 'publishing-source-confirmed') ||
      deployment.channel !== 'public-demo' || deployment.source_commit !== sourceCommit ||
      deployment.demonstration_release !== releaseId || deployment.build_manifest_sha256 !== manifestSha256) {
    throw Error('deployment.json: channel, source commit, release or manifest digest differs from expected public demo');
  }
  const manifestBytes = await read('build-manifest.json', 'json');
  if (sha256(manifestBytes) !== manifestSha256) throw Error('build-manifest.json: SHA-256 mismatch');
  const manifest = json(manifestBytes, 'build-manifest.json');
  const manifestFields = ['releaseId', 'algorithm', 'assets'];
  const hasAssetProfile = isObject(manifest) && Object.hasOwn(manifest, 'assetProfile');
  if (!exactKeys(manifest, hasAssetProfile ? [...manifestFields, 'assetProfile'] : manifestFields) ||
      manifest.releaseId !== releaseId || manifest.algorithm !== 'sha256' || !isObject(manifest.assets)) {
    throw Error('build-manifest.json: unexpected manifest schema, algorithm or release ID');
  }
  if (hasAssetProfile && !isSplitProfile(manifest.assetProfile)) {
    throw Error('build-manifest.json: unexpected asset profile');
  }
  const paths = Object.keys(manifest.assets).sort();
  let inventory;
  try {
    inventory = assertAssetInventory(paths, hasAssetProfile ? manifest.assetProfile : undefined);
  } catch (err) {
    throw Error('build-manifest.json: unexpected asset paths', { cause: err });
  }
  for (const path of paths) {
    const entry = manifest.assets[path];
    if (!exactKeys(entry, ['sha256', 'bytes']) || !isText(entry.sha256, SHA) ||
        !Number.isSafeInteger(entry.bytes) || entry.bytes < 1 || entry.bytes > LIMIT.asset) {
      throw Error(path + ': invalid expected hash or byte count');
    }
  }
  for (const path of paths) {
    const entry = manifest.assets[path];
    const type = path.split('.').at(-1);
    const bytes = await read(path, type, entry.bytes);
    if (bytes.length !== entry.bytes || sha256(bytes) !== entry.sha256) {
      throw Error(path + ': served build asset size or SHA-256 mismatch');
    }
    files.set(path, bytes);
  }
  const root = await read('', 'html', files.get('index.html').length);
  if (!root.equals(files.get('index.html'))) throw Error('Site root does not serve the pinned index.html');
  const index = files.get('index.html').toString('utf8');
  const src = references(index, 'src');
  const href = references(index, 'href');
  if (src.length !== 1 || src[0] !== './' + inventory.entryJs || href.length !== 1 || href[0] !== './' + inventory.entryCss) {
    throw Error('index.html: expected exact relative JavaScript and stylesheet references');
  }
  if (hasAssetProfile) verifySplitIndex(index, inventory);
  const release = json(files.get('data/release.json'), 'data/release.json');
  if (!isObject(release) || release.releaseId !== releaseId) throw Error('data/release.json: release ID mismatch');
  return {
    status: 'verified', scope: allowLocal && base.href !== PUBLIC_URL ? 'local-fixture' : 'public-demo',
    channel: deployment.channel, url: base.href, sourceCommit, releaseId,
    ...(hasRequestMarker ? { deploymentRequest: deployment.deployment_request } : {}),
    ...(hasAssetProfile ? { assetProfile: manifest.assetProfile } : {}),
    buildManifestSha256: manifestSha256, deploymentMetadataSha256: sha256(deploymentBytes),
    assets: Object.fromEntries(paths.map(path => [path, manifest.assets[path]])), siteRootMatchesIndex: true,
    checkedAtUtc: new Date().toISOString(),
  };
}

async function cli() {
  const { values: v } = parseArgs({ options: {
    url: { type: 'string' }, 'source-commit': { type: 'string' }, release: { type: 'string' },
    'manifest-sha256': { type: 'string' }, 'allow-local': { type: 'boolean' }, help: { type: 'boolean' },
  } });
  if (v.help) {
    console.log('Usage: node scripts/verify-demo.mjs --source-commit <SHA-1> --release <build ID> --manifest-sha256 <SHA-256> [--url <base URL/> --allow-local]');
    return;
  }
  const receipt = await verifyDemo({
    url: v.url, sourceCommit: v['source-commit'], releaseId: v.release,
    manifestSha256: v['manifest-sha256'], allowLocal: v['allow-local'],
  });
  console.log(JSON.stringify(receipt, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  cli().catch(err => {
    console.error('Demo verification failed: ' + err.message);
    process.exitCode = 1;
  });
}
