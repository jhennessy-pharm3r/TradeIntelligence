import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {benchmarkBase,loadAssetInventory,requestedAssetPath,summarizeRequestSets} from '../scripts/measure-market-performance.mjs';

const assets={
  'assets/index-main.js':'console.log("site entry");\n',
  'assets/OnlineAtlasMap-lazy.js':'console.log("deferred example");\n',
  'assets/index-main.css':'body {color:black}\n',
  'data/release.json':'{"releaseId":"fixture"}\n',
};
const digest=value=>createHash('sha256').update(value).digest('hex');
const manifest=()=>({algorithm:'sha256',releaseId:'fixture',assetProfile:'fixture-profile',
  assets:Object.fromEntries(Object.entries(assets).map(([path,body])=>[path,{bytes:Buffer.byteLength(body),sha256:digest(body)}])),
});
async function localFixture(t,receipt=manifest(),override={}){
  const paths=[];
  const manifestBytes=JSON.stringify(receipt);
  const server=createServer((req,res)=>{
    const path=new URL(req.url,'http://localhost').pathname;
    paths.push(path);
    const body=path==='/app/build-manifest.json'?manifestBytes:{...assets,...override}[path.slice('/app/'.length)];
    if(!path.startsWith('/app/')||body===undefined){res.writeHead(404);res.end();return;}
    res.end(body);
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve())));
  return {base:benchmarkBase(`http://127.0.0.1:${server.address().port}/app`),paths,manifestBytes};
}

test('counts packaged JS/CSS independently from unique route requests and groups differing cold samples',async t=>{
  const {base,paths,manifestBytes}=await localFixture(t);
  const {identity,packaged,inventory}=await loadAssetInventory(base);
  const entry='assets/index-main.js',lazy='assets/OnlineAtlasMap-lazy.js',css='assets/index-main.css';
  assert.deepEqual(identity,{releaseId:'fixture',assetProfile:'fixture-profile',manifestSha256:digest(manifestBytes)});
  assert.deepEqual(packaged.allManifestAssets,{assetCount:4,rawBytes:Object.values(assets).reduce((sum,body)=>sum+Buffer.byteLength(body),0)});
  assert.equal(packaged.js.gzipEstimateBytes,gzipSync(assets[entry]).length+gzipSync(assets[lazy]).length);
  assert.equal(packaged.css.gzipEstimateBytes,gzipSync(assets[css]).length);
  assert(!paths.includes('/app/data/release.json'),'data count is from manifest, not an extra read');
  const overview=[entry,css,entry].map(path=>requestedAssetPath(new URL(path+'?version=1',base),base,inventory));
  const second=[css,entry];
  const observed=summarizeRequestSets([overview,second,[entry,lazy,css]],inventory);
  assert.equal(observed.sampleCount,3);
  assert.deepEqual(observed.sets.map(set=>set.sampleCount),[2,1]);
  assert.deepEqual(observed.sets[0].js,{assetCount:1,rawBytes:Buffer.byteLength(assets[entry]),
    gzipEstimateBytes:gzipSync(assets[entry]).length,paths:[entry]});
  assert.deepEqual(observed.sets[0].css.paths,[css]);
  assert.deepEqual(observed.sets[1].js,packaged.js);
  assert.equal(requestedAssetPath(new URL('data/release.json',base),base,inventory),null);
  assert.equal(requestedAssetPath(new URL('/app-other/'+entry,base),base,inventory),null);
  assert.equal(requestedAssetPath('https://outside.invalid/app/'+entry,base,inventory),null);
  assert.throws(()=>summarizeRequestSets([[css]],inventory),/no manifest-listed JavaScript/);
});

test('rejects a mismatched package file before a benchmark can represent its bytes',async t=>{
  const file='assets/index-main.js';
  const tampered=assets[file].replace('site','fake'); // same size, wrong digest
  const {base}=await localFixture(t,manifest(),{[file]:tampered});
  await assert.rejects(loadAssetInventory(base),/Package asset does not match the manifest/);
});

test('does not fetch escaped or external manifest URLs',async t=>{
  const receipt=manifest();
  receipt.assets['../outside.js']={bytes:1,sha256:'4'.repeat(64)};
  const {base,paths}=await localFixture(t,receipt);
  await assert.rejects(loadAssetInventory(base),/Malformed package manifest entry/);
  assert.deepEqual(paths,['/app/build-manifest.json']);
  assert.throws(()=>benchmarkBase('https://outside.invalid/'),/local production package URL/);
  assert.throws(()=>benchmarkBase('http://user:secret@localhost/app/'),/local production package URL/);
});
