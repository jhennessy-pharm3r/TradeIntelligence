import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const base='https://jhennessy-pharm3r.github.io/TradeIntelligence/';
const [source,expected,phase]=process.argv.slice(2);
assert(/^[a-f0-9]{40}$/.test(source??''),'Invalid expected runtime commit');
assert(/^[a-f0-9]{64}$/.test(expected??''),'Invalid expected manifest SHA-256');
assert(['before','after'].includes(phase),'Invalid verification phase');
const sha=b=>createHash('sha256').update(b).digest('hex');
const out=resolve('live-verification');
mkdirSync(out,{recursive:true});
async function fetchBytes(path){
  const response=await fetch(base+path,{headers:{'Cache-Control':'no-cache'},redirect:'error',signal:AbortSignal.timeout(30000)});
  assert(response.ok,'Public HTTP '+response.status+' at '+path);
  return Buffer.from(await response.arrayBuffer());
}
async function marker(){
  const m=JSON.parse(await fetchBytes('deployment.json'));
  assert.equal(m.channel,'public-demo');
  assert.equal(m.source_commit,source);
  assert.equal(m.build_manifest_sha256,expected);
  return m;
}
// Bounded deployment propagation; never certify a different runtime.
let m;
for(let attempt=0;attempt<(phase==='before'?36:1);attempt++){
  try{m=await marker();break}catch(e){
    if(phase==='after'||attempt===35)throw e;
    console.log('Expected public marker not ready:',attempt+1);
    await new Promise(r=>setTimeout(r,10000));
  }
}
const raw=await fetchBytes('build-manifest.json');
assert.equal(sha(raw),expected,'Public manifest digest mismatch');
const manifest=JSON.parse(raw);
assert.equal(manifest.releaseId,m.demonstration_release);
assert.equal(manifest.algorithm,'sha256');
const required=['index.html','data/release.json','data/market-index.json','data/market-2026-08.json','data/market-2026-09.json','data/market-2026-10.json','data/market-ndc-index.json'];
const names=Object.keys(manifest.assets);
const derived=names.filter(p=>!required.includes(p));
assert(required.every(p=>names.includes(p))&&derived.length===2&&derived.every(p=>/^assets\/index-[A-Za-z0-9_-]+\.(js|css)$/.test(p))&&derived.some(p=>p.endsWith('.js'))&&derived.some(p=>p.endsWith('.css')),'Unexpected public asset inventory');
const assets=[];
for(const path of names){
  const meta=manifest.assets[path],bytes=await fetchBytes(path);
  assert.equal(bytes.length,meta.bytes,'Asset size mismatch: '+path);
  assert.equal(sha(bytes),meta.sha256,'Asset hash mismatch: '+path);
  assets.push({path,bytes:bytes.length,sha256:meta.sha256});
}
assert.equal(sha(await fetchBytes('')),manifest.assets['index.html'].sha256,'Public root mismatch');
await marker();
const receipt={phase,checkedUtc:new Date().toISOString(),base,sourceCommit:source,manifestSha256:expected,releaseId:manifest.releaseId,assets};
writeFileSync(resolve(out,phase+'.json'),JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify(receipt));
if(phase==='before'){
  // Reuse the actual tested source suite, not a weaker set of route checks.
  // Only rewrite page.goto's leading root to resolve under GitHub Pages'
  // repository subpath, leaving assertions, filters and screenshots intact.
  mkdirSync('live-audit-tests',{recursive:true});
  for(const name of ['application-shell.spec.ts','historical-reagent-investigation.spec.ts']){
    const code=readFileSync('tests/'+name,'utf8');
    const rewritten=code.replaceAll("page.goto('/","page.goto('./");
    assert.notEqual(rewritten,code,'Expected route adaptation absent: '+name);
    assert(!rewritten.includes("page.goto('/"),'Unexpected absolute local route: '+name);
    writeFileSync('live-audit-tests/'+name,rewritten);
  }
  writeFileSync('playwright.live-audit.config.ts',`import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'./live-audit-tests',testMatch:'*.spec.ts',outputDir:'live-audit-results',
  retries:0,workers:2,reporter:[['list'],['json',{outputFile:'live-verification/browser-results.json'}]],
  use:{baseURL:'https://jhennessy-pharm3r.github.io/TradeIntelligence/',storageState:{cookies:[],origins:[{origin:'https://jhennessy-pharm3r.github.io',localStorage:[{name:'pharm3r-atlas-mode',value:'offline'}]}]},screenshot:'only-on-failure'}
});
`);
}
