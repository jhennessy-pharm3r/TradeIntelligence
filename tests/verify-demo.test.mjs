import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { verifyDemo } from '../scripts/verify-demo.mjs';

const JS = 'assets/index-test01.js';
const CSS = 'assets/index-test01.css';
const SHA = 'a'.repeat(40);
const RELEASE = 'integrated-test-fixture';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const json = value => Buffer.from(JSON.stringify(value));
const mime = f => ({ js: 'application/javascript', css: 'text/css', json: 'application/json',
  html: 'text/html' })[f.split('.').at(-1)];
const INDEX = Buffer.from('<!doctype html><script type="module" src="./' + JS +
  '"></script><link rel="stylesheet" href="./' + CSS + '">');

const SPLIT_PROFILE = 'deferred-online-atlas-v1';
const CHUNK_JS = 'assets/OnlineAtlasMap-testAtlas1.js';
const CHUNK_CSS = 'assets/OnlineAtlasMap-testAtlas1.css';
const MARKETS = ['data/market-index.json', 'data/market-2026-08.json',
  'data/market-2026-09.json', 'data/market-2026-10.json'];
const NDC = 'data/market-ndc-index.json';
const SPLIT_INDEX = '<!doctype html><html lang="en"><head><meta charset="UTF-8">' +
  '<meta name="referrer" content="no-referrer">' +
  '<meta http-equiv="Content-Security-Policy" content="connect-src \'self\' https://tiles.openfreemap.org; ' +
  'img-src \'self\' data: blob: https://tiles.openfreemap.org; worker-src \'self\' blob:">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
  '<meta name="description" content="Pharm3r Global Trade Intelligence public evidence workbench">' +
  '<title>Pharm3r Global Trade Intelligence</title>  <script type="module" crossorigin src="./' + JS +
  '"></script>\n  <link rel="stylesheet" crossorigin href="./' + CSS +
  '">\n</head><body><div id="root"></div></body></html>\n';

function setAsset(files, manifest, path, body) {
  const bytes = Buffer.from(body);
  files.set(path, bytes);
  manifest.assets[path] = {sha256: digest(bytes), bytes: bytes.length};
}

function addMarketAssets(files, manifest, withNdc) {
  for (const path of withNdc ? [...MARKETS, NDC] : MARKETS) {
    setAsset(files, manifest, path, json({fixture: true}));
  }
}

function splitFixture(edit = () => {}) {
  return fixture((files, manifest) => {
    manifest.assetProfile = SPLIT_PROFILE;
    addMarketAssets(files, manifest, true);
    setAsset(files, manifest, 'index.html', SPLIT_INDEX);
    setAsset(files, manifest, JS, 'export const loadFixture = () => import("./' + CHUNK_JS.split('/').at(-1) + '");');
    setAsset(files, manifest, CHUNK_JS, 'export const fixture = true;');
    setAsset(files, manifest, CHUNK_CSS, '.atlas-fixture { color: blue; }');
    edit(files, manifest);
  });
}

function fixture(edit = () => {}) {
  const files = new Map([
    [JS, Buffer.from('console.log("synthetic test fixture only")')],
    [CSS, Buffer.from('body { margin: 0 }')],
    ['index.html', INDEX],
    ['data/release.json', json({releaseId: RELEASE})],
  ]);
  const manifest = { releaseId: RELEASE, algorithm: 'sha256',
    assets: Object.fromEntries([...files].map(([p, b]) => [p, {sha256: digest(b), bytes: b.length}])) };
  edit(files, manifest);
  const manifestBytes = json(manifest);
  const manifestSha256 = digest(manifestBytes);
  files.set('build-manifest.json', manifestBytes);
  files.set('deployment.json', json({channel: 'public-demo', source_commit: SHA,
    demonstration_release: RELEASE, build_manifest_sha256: manifestSha256}));
  return {files, params: {allowLocal: true, sourceCommit: SHA, releaseId: RELEASE, manifestSha256}};
}

async function serve(f, work, overrides = {}) {
  const requests = [];
  const server = createServer((req, res) => {
    const basePath = '/TradeIntelligence/';
    requests.push(req.url);
    if (!req.url.startsWith(basePath)) { res.writeHead(404).end(); return; }
    const key = req.url.slice(basePath.length) || 'root';
    const path = key === 'root' ? 'index.html' : key;
    if (overrides[key]) { overrides[key](res, f.files.get(path)); return; }
    const value = f.files.get(path);
    if (!value) { res.writeHead(404).end(); return; }
    res.writeHead(200, {'Content-Type': mime(path)}).end(value);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const params = {...f.params, url: 'http://127.0.0.1:' + server.address().port + '/TradeIntelligence/'};
  try { return await work(params, requests); }
  finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
}

test('verifies all served fixture paths, roots, independent digest and exact source ID', async () => {
  await serve(fixture(), async (params, requests) => {
    const result = await verifyDemo(params);
    assert.equal(result.status, 'verified');
    assert.equal(result.scope, 'local-fixture');
    assert.equal(result.sourceCommit, SHA);
    assert.equal(result.releaseId, RELEASE);
    assert.equal(result.buildManifestSha256, params.manifestSha256);
    assert.equal(result.siteRootMatchesIndex, true);
    assert.equal(Object.keys(result.assets).length, 4);
    assert.deepEqual(requests.map(p => p.replace('/TradeIntelligence/', '')).sort(),
      ['', JS, CSS, 'build-manifest.json', 'data/release.json', 'deployment.json', 'index.html'].sort());
  });
});

test('the original unprofiled eight and nine asset manifests still verify', async () => {
  for (const withNdc of [false, true]) {
    await serve(fixture((files, m) => addMarketAssets(files, m, withNdc)), async p => {
      const r = await verifyDemo(p);
      assert.equal(Object.keys(r.assets).length, withNdc ? 9 : 8);
      assert.equal(Object.hasOwn(r, 'assetProfile'), false);
    });
  }
});

test('explicit split profile verifies exactly eleven assets and both deferred bytes', async () => {
  const f = splitFixture();
  await serve(f, async (p, requests) => {
    const r = await verifyDemo(p);
    assert.equal(r.assetProfile, SPLIT_PROFILE);
    assert.equal(r.siteRootMatchesIndex, true);
    assert.deepEqual(Object.keys(r.assets), [JS, CSS, CHUNK_JS, CHUNK_CSS, 'index.html',
      'data/release.json', ...MARKETS, NDC].sort());
    for (const path of [CHUNK_JS, CHUNK_CSS]) {
      const bytes = f.files.get(path);
      assert.deepEqual(r.assets[path], {sha256: digest(bytes), bytes: bytes.length});
      assert.equal(requests.filter(req => req === '/TradeIntelligence/' + path).length, 1);
    }
    assert.equal(requests.length, 14); // marker, manifest, eleven assets, site root
  });
});

test('split profile cannot be guessed, substituted, extended, or applied to partial/extra inventories', async () => {
  const cases = [
    ['absent profile', (_f, m) => { delete m.assetProfile; }, /unexpected asset paths/],
    ['unknown profile', (_f, m) => { m.assetProfile = 'deferred-online-atlas-v2'; }, /unexpected asset profile/],
    ['legacy profile literal', (_f, m) => { m.assetProfile = 'legacy'; }, /unexpected asset profile/],
    ['null profile', (_f, m) => { m.assetProfile = null; }, /unexpected asset profile/],
    ['array profile', (_f, m) => { m.assetProfile = [SPLIT_PROFILE]; }, /unexpected asset profile/],
    ['extra top-level field', (_f, m) => { m.extra = true; }, /unexpected manifest schema/],
    ['missing chunk stylesheet', (_f, m) => { delete m.assets[CHUNK_CSS]; }, /unexpected asset paths/],
    ['split profile on legacy inventory', (_f, m) => {
      delete m.assets[CHUNK_JS];
      delete m.assets[CHUNK_CSS];
    }, /unexpected asset paths/],
    ['missing registry', (_f, m) => { delete m.assets[NDC]; }, /unexpected asset paths/],
    ['second chunk script', (_f, m) => { m.assets['assets/OnlineAtlasMap-second.js'] = m.assets[CHUNK_JS]; },
      /unexpected asset paths/],
    ['nested chunk alias', (_f, m) => {
      m.assets['assets/fixtures/' + CHUNK_JS.split('/').at(-1)] = m.assets[CHUNK_JS];
      delete m.assets[CHUNK_JS];
    }, /unexpected asset paths/],
    ['malformed chunk metadata', (_f, m) => { m.assets[CHUNK_JS].bytes = 0; }, /invalid expected hash or byte count/],
    ['oversized chunk metadata', (_f, m) => { m.assets[CHUNK_CSS].bytes = 16 * 1024 * 1024 + 1; },
      /invalid expected hash or byte count/],
  ];
  for (const [name, edit, message] of cases) {
    await serve(splitFixture(edit), async (p, requests) => {
      await assert.rejects(verifyDemo(p), message, name);
      assert.deepEqual(requests, ['/TradeIntelligence/deployment.json', '/TradeIntelligence/build-manifest.json'], name);
    });
  }
});

test('split chunk redirects, MIME mismatches, substitutions and oversized responses fail closed', async () => {
  const f = splitFixture();
  await serve(f, async (p, requests) => {
    await assert.rejects(verifyDemo(p), /OnlineAtlasMap-testAtlas1\.js: HTTP 302/);
    assert.equal(requests.includes('/TradeIntelligence/' + JS), false);
  }, {
    [CHUNK_JS](res) { res.writeHead(302, {Location: './index-test01.js'}).end(); },
  });
  await serve(f, p => assert.rejects(verifyDemo(p), /OnlineAtlasMap-testAtlas1\.css: unexpected Content-Type/), {
    [CHUNK_CSS](res, bytes) { res.writeHead(200, {'Content-Type': 'text/plain'}).end(bytes); },
  });
  await serve(f, p => assert.rejects(verifyDemo(p), /OnlineAtlasMap-testAtlas1\.js: served build asset size or SHA-256 mismatch/), {
    [CHUNK_JS](res, bytes) {
      res.writeHead(200, {'Content-Type': mime(CHUNK_JS)}).end(Buffer.alloc(bytes.length, 45));
    },
  });
  await serve(f, p => assert.rejects(verifyDemo(p), /OnlineAtlasMap-testAtlas1\.css: response exceeds byte cap/), {
    [CHUNK_CSS](res, bytes) { res.writeHead(200, {'Content-Type': mime(CHUNK_CSS)}).end(Buffer.concat([bytes, Buffer.from('\n')])); },
  });
});

test('split shell must reference only direct main entrypoints and retain reviewed head metadata', async () => {
  const cases = [
    ['chunk as main', SPLIT_INDEX.replace(JS, CHUNK_JS), /expected exact relative JavaScript/],
    ['chunk preload', SPLIT_INDEX.replace('</head>', '<link rel="modulepreload" href="./' + CHUNK_JS + '"></head>'),
      /expected exact relative JavaScript/],
    ['unquoted main script', SPLIT_INDEX.replace('src="./' + JS + '"', 'src=./' + JS), /expected exact relative JavaScript/],
    ['extra harmless attribute', SPLIT_INDEX.replace('type="module"', 'type="module" data-fixture="extra"'), /reviewed.*shell/i],
    ['no referrer policy', SPLIT_INDEX.replace('<meta name="referrer" content="no-referrer">', ''), /reviewed.*shell/i],
  ];
  for (const [name, index, error] of cases) {
    await serve(splitFixture((f, m) => setAsset(f, m, 'index.html', index)),
      p => assert.rejects(verifyDemo(p), error, name));
  }
});

test('refuses live verification without external commit, release and manifest hash pins', async () => {
  await assert.rejects(verifyDemo({}), /independently obtained/);
  await assert.rejects(verifyDemo({...fixture().params, url: 'https://example.org/'}), /this project/);
  await assert.rejects(verifyDemo({...fixture().params, allowLocal: false, url: 'http://127.0.0.1:12345/'}), /allow-local/);
});

test('fails closed on a 404 and on a redirect', async () => {
  const f = fixture();
  await serve(f, p => assert.rejects(verifyDemo(p), /deployment\.json: HTTP 404/), {
    'deployment.json'(res) { res.writeHead(404).end(); },
  });
  await serve(f, p => assert.rejects(verifyDemo(p), /HTTP 302/), {
    'deployment.json'(res) { res.writeHead(302, { Location: '/other/' }).end(); },
  });
});

test('rejects wrong channel, commit, demo ID or manifest digest at metadata', async () => {
  for (const [field, value] of Object.entries({
    channel: 'client-release', source_commit: 'b'.repeat(40), demonstration_release: 'obsolete',
    build_manifest_sha256: 'b'.repeat(64),
  })) {
    const f = fixture();
    const d = JSON.parse(f.files.get('deployment.json'));
    f.files.set('deployment.json', json({...d, [field]: value}));
    await serve(f, p => assert.rejects(verifyDemo(p), /differs from expected public demo/));
  }
});

test('accepts only the reviewed optional deployment request marker', async () => {
  const f = fixture();
  const d = JSON.parse(f.files.get('deployment.json'));
  f.files.set('deployment.json', json({...d, deployment_request: 'publishing-source-confirmed'}));
  await serve(f, async p => {
    const r = await verifyDemo(p);
    assert.equal(r.deploymentRequest, 'publishing-source-confirmed');
  });
  for (const extra of [{deployment_request: 'unapproved-value'}, {unexpected: 'anything'},
    {deployment_request: 'publishing-source-confirmed', unexpected: true}]) {
    f.files.set('deployment.json', json({...d, ...extra}));
    await serve(f, p => assert.rejects(verifyDemo(p), /differs from expected public demo/));
  }
});

test('rejects metadata-compatible altered manifest', async () => {
  const f = fixture();
  f.files.set('build-manifest.json', Buffer.concat([f.files.get('build-manifest.json'), Buffer.from('\n')]));
  await serve(f, p => assert.rejects(verifyDemo(p), /build-manifest\.json: SHA-256 mismatch/));
});

test('rejects escaped paths before fetching any asset', async () => {
  const f = fixture((_, m) => {
    m.assets['../index.html'] = m.assets['index.html'];
    delete m.assets['index.html'];
  });
  await serve(f, async (p, requests) => {
    await assert.rejects(verifyDemo(p), /unexpected asset paths/);
    assert.equal(requests.length, 2);
  });
});

test('rejects corrupt assets, invalid MIME and a mismatching root', async () => {
  const f = fixture();
  await serve(f, p => assert.rejects(verifyDemo(p), /asset size or SHA-256 mismatch/), {
    [JS](res, bytes) { res.writeHead(200, {'Content-Type': mime(JS)}).end(Buffer.alloc(bytes.length, 45)); },
  });
  await serve(f, p => assert.rejects(verifyDemo(p), /unexpected Content-Type/), {
    [CSS](res) { res.writeHead(200, {'Content-Type': 'text/plain'}).end('hello'); },
  });
  await serve(f, p => assert.rejects(verifyDemo(p), /Site root does not serve the pinned/), {
    root(res) { res.writeHead(200, {'Content-Type': 'text/html'}).end('<html>Other root</html>'); },
  });
});

test('rejects matching asset bytes with wrong built release ID', async () => {
  const f = fixture((files, m) => {
    const b = json({releaseId: 'unrelated'});
    files.set('data/release.json', b);
    m.assets['data/release.json'] = {sha256: digest(b), bytes: b.length};
  });
  await serve(f, p => assert.rejects(verifyDemo(p), /data\/release\.json: release ID mismatch/));
});

test('rejects hashed HTML referencing an unlisted JS file', async () => {
  const f = fixture((files, m) => {
    const b = Buffer.from(INDEX.toString().replace(JS, 'assets/index-previous.js'));
    files.set('index.html', b);
    m.assets['index.html'] = {sha256: digest(b), bytes: b.length};
  });
  await serve(f, p => assert.rejects(verifyDemo(p), /expected exact relative JavaScript/));
});

test('a stale but coherent deployment stops at metadata and never claims the queued build', async () => {
  await serve(fixture(), async (p, requests) => {
    await assert.rejects(verifyDemo({...p, sourceCommit: 'b'.repeat(40), releaseId: 'queued-expected'}), /differs from expected public demo/);
    assert.deepEqual(requests, ['/TradeIntelligence/deployment.json']);
  });
});

test('rejects a missing release asset, even with a correct marker and manifest', async () => {
  const f = fixture();
  f.files.delete('data/release.json');
  await serve(f, p => assert.rejects(verifyDemo(p), /data\/release\.json: HTTP 404/));
});

test('streamed response cannot exceed the byte count from the reviewed manifest', async () => {
  await serve(fixture(), p => assert.rejects(verifyDemo(p), /response exceeds byte cap/), {
    [CSS](res, bytes) {
      res.writeHead(200, {'Content-Type': mime(CSS)});
      res.write(bytes);
      res.end('unexpected tail');
    },
  });
});

test('CLI emits fixture-only verified JSON and exits one without a success receipt on stale pins', async () => {
  const path = fileURLToPath(new URL('../scripts/verify-demo.mjs', import.meta.url));
  const run = promisify(execFile);
  await serve(fixture(), async p => {
    const command = commit => [path, '--allow-local', '--url', p.url, '--source-commit', commit,
      '--release', p.releaseId, '--manifest-sha256', p.manifestSha256];
    const r = await run(process.execPath, command(p.sourceCommit));
    assert.equal(r.stderr, '');
    assert.equal(JSON.parse(r.stdout).scope, 'local-fixture');
    await assert.rejects(run(process.execPath, command('d'.repeat(40))), err =>
      err.code === 1 && err.stdout === '' && /differs from expected public demo/.test(err.stderr));
  });
});

test('market-free split profile verifies the six retained assets and excludes all retired paths',async()=>{
 const profile='market-free-online-atlas-v1';
 const f=splitFixture((files,m)=>{
  m.assetProfile=profile;
  for(const path of [...MARKETS,NDC]){files.delete(path);delete m.assets[path];}
 });
 await serve(f,async(p,requests)=>{
  const r=await verifyDemo(p);
  assert.equal(r.assetProfile,profile);
  assert.equal(r.siteRootMatchesIndex,true);
  assert.equal(Object.keys(r.assets).length,6);
  assert.equal(requests.length,9);
  assert(!requests.some(path=>path.includes('/data/market-')));
 });
 await serve(splitFixture((_f,m)=>{m.assetProfile=profile;}),p=>assert.rejects(verifyDemo(p),/unexpected asset paths/));
});
