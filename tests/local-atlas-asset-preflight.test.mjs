import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,mkdirSync,writeFileSync,existsSync,unlinkSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {assertInventory,inspectAssetDirectory,vettedPrototypeIndex} from '../scripts/local-atlas-asset-preflight.mjs';
const entry='assets/index-Ab_c0.js',css='assets/index-D98-i.css',vec='assets/OnlineAtlasMap-Ab0_.js',vcss='assets/OnlineAtlasMap-a-b1.css';
const fixed=['index.html','data/release.json',entry,css];
const market=['data/market-index.json','data/market-2026-08.json','data/market-2026-09.json','data/market-2026-10.json'];
const ndc='data/market-ndc-index.json';
const split=[...fixed,...market,ndc,vec,vcss],candidate='deferred-online-atlas-v1';
const dynamic='src/atlas/OnlineAtlasMap.tsx';
const graph={'index.html':{file:entry,name:'index',src:'index.html',isEntry:true,dynamicImports:[dynamic],css:[css]},[dynamic]:{file:vec,name:'OnlineAtlasMap',src:dynamic,isDynamicEntry:true,imports:['index.html'],css:[vcss]}};
const html=vettedPrototypeIndex({entryJs:entry,entryCss:css});
function fixture(t,paths=split){
 const root=mkdtempSync(join(tmpdir(),'atlas-preflight-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 mkdirSync(join(root,'assets'));mkdirSync(join(root,'data'));
 for(const p of paths)writeFileSync(join(root,p),p==='index.html'?html:p==='data/release.json'?'{"releaseId":"integrated-2026-12-02-example"}':'{}');
 return root;
}
test('legacy keeps exact archived 4, 8 and 9 sets, not hidden vector pair',()=>{
 for(const p of [fixed,[...fixed,...market],[...fixed,...market,ndc]])assert.deepEqual(assertInventory(p),{entryJs:entry,entryCss:css});
 assert.throws(()=>assertInventory(split),/legacy inventory/);
 assert.throws(()=>assertInventory([...fixed,ndc]),/legacy inventory/);
 assert.throws(()=>assertInventory([...fixed,...market.slice(1)]),/legacy inventory/);
});
test('split is explicit, exact, full market group and one named pair',()=>{
 assert.deepEqual(assertInventory(split,candidate),{entryJs:entry,entryCss:css,vectorJs:vec,vectorCss:vcss});
 assert.throws(()=>assertInventory(split,'version19'),/Unknown/);
 for(const p of [ndc,market[0],vec,vcss])assert.throws(()=>assertInventory(split.filter(x=>x!==p),candidate));
 for(const p of ['assets/Other.js','assets/OnlineAtlasMap-extra.js',vec,'../data/external.json','assets/extra.css'])assert.throws(()=>assertInventory([...split,p],candidate));
});
test('dry-run hashes all exact bytes and never writes a deploy manifest',t=>{
 const root=fixture(t);
 const r=inspectAssetDirectory(root,{profile:candidate,privateViteManifest:graph});
 assert.equal(r.status,'local-preflight-only');assert.equal(r.assets,11);assert.equal(r.manifest.assetProfile,candidate);
 assert.equal(r.manifest.assets[vec].bytes,2);assert.match(r.manifest.assets[vec].sha256,/^[a-f0-9]{64}$/);
 assert.equal(existsSync(join(root,'build-manifest.json')),false);
});
test('refuses release if private metadata omits the dynamic import, companion CSS or graph scope',t=>{
 const root=fixture(t);
 assert.throws(()=>inspectAssetDirectory(root,{profile:candidate}),/entr(y|ies)/);
 for(const modify of [g=>delete g['index.html'].dynamicImports,g=>g[dynamic].css=[],g=>g[dynamic].file=entry,g=>g.extra={},g=>g['index.html'].imports=[dynamic]]){
  const g=structuredClone(graph);modify(g);
  assert.throws(()=>inspectAssetDirectory(root,{profile:candidate,privateViteManifest:g}),/entr(y|ies)/);
 }
});
test('old legacy manifest must be identical; no trust for mutated payload bytes',t=>{
 const root=fixture(t,[...fixed,...market,ndc]);
 const r=inspectAssetDirectory(root);
 writeFileSync(join(root,'build-manifest.json'),JSON.stringify(r.manifest,null,2)+'\n');
 assert.equal(inspectAssetDirectory(root).prospectiveManifestSha256,r.prospectiveManifestSha256);
 writeFileSync(join(root,entry),'different');
 assert.throws(()=>inspectAssetDirectory(root),/byte mismatch/);
});
test('rejects symlink, extra directory and unexpected public metadata',t=>{
 const root=fixture(t),inspect=()=>inspectAssetDirectory(root,{profile:candidate,privateViteManifest:graph});
 symlinkSync(join(root,entry),join(root,'assets','symlink.js'));
 assert.throws(inspect,/non-regular/);unlinkSync(join(root,'assets','symlink.js'));
 mkdirSync(join(root,'.vite'));assert.throws(inspect,/Unexpected artifact directory/);rmSync(join(root,'.vite'),{recursive:true});
 writeFileSync(join(root,'build-manifest.json'),'{}');
 assert.throws(inspect,/Prototype must not retain/);
});
test('rejects preload/direct split entry, altered base, and non-module or inline script',t=>{
 const root=fixture(t),inspect=()=>inspectAssetDirectory(root,{profile:candidate,privateViteManifest:graph});
 for(const h of [html+'<link rel="modulepreload" href="./'+vec+'">',html.replace(entry,vec),'<base href="./other/">'+html,html.replace('type="module"','defer'),html+'<script></script>',html.replace('crossorigin src=', 'crossorigin src="./'+vec+'" src='),html.replace('content="no-referrer"','content="unsafe-url"'),html.replace('href="./'+css+'"','href='+css)]){
  writeFileSync(join(root,'index.html'),h); assert.throws(inspect,/Unexpected index entry/);
 }
});
test('rejects empty or changed-length artifact and invalid release identity',t=>{
 const root=fixture(t),inspect=()=>inspectAssetDirectory(root,{profile:candidate,privateViteManifest:graph});
 writeFileSync(join(root,vec),'');assert.throws(inspect,/bounded/);writeFileSync(join(root,vec),'{}');
 writeFileSync(join(root,'data/release.json'),'{"releaseId":"//not-a-release"}');
 assert.throws(inspect,/release ID/);
});
