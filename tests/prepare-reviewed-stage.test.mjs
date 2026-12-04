import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {SPLIT_PROFILE,MARKET_FREE_PROFILE,vettedPrototypeIndex} from '../scripts/asset-profiles.mjs';
import {prepareReviewedStage} from '../scripts/prepare-reviewed-stage.mjs';
const entryJs='assets/index-js0.js',entryCss='assets/index-css0.css';
const vectorJs='assets/OnlineAtlasMap-js1.js',vectorCss='assets/OnlineAtlasMap-css1.css';
const base=['index.html','data/release.json',entryJs,entryCss];
const market=['data/market-index.json','data/market-2026-08.json','data/market-2026-09.json','data/market-2026-10.json'];
const ndc='data/market-ndc-index.json',nine=[...base,...market,ndc];
const sourceCommit='a'.repeat(40);
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(t,{paths=nine,profile,index=vettedPrototypeIndex({entryJs,entryCss})}={}){
 const temporary=mkdtempSync(join(tmpdir(),'reviewed-stage-'));
 t.after(()=>rmSync(temporary,{recursive:true,force:true}));
 const from=join(temporary,'dist'),to=join(temporary,'site');
 mkdirSync(from);
 const manifest={releaseId:'integrated-2026-12-02-example',algorithm:'sha256',...(profile===undefined?{}:{assetProfile:profile}),assets:{}};
 for(const name of paths){
  const p=join(from,name);mkdirSync(dirname(p),{recursive:true});
  const bytes=Buffer.from(name==='index.html'?index:name==='data/release.json'?JSON.stringify({releaseId:manifest.releaseId}):'fixture '+name);
  writeFileSync(p,bytes);
  manifest.assets[name]={bytes:bytes.length,sha256:hash(bytes)};
 }
 const writeManifest=()=>{const b=Buffer.from(JSON.stringify(manifest,null,2)+'\n');writeFileSync(join(from,'build-manifest.json'),b);return hash(b);};
 const expected=writeManifest();
 return {from,to,sourceCommit,manifest,writeManifest,expected};
}
test('three legacy artifact sizes stage exactly without any profile change',t=>{
 for(const paths of [base,[...base,...market],nine]){
  const a=fixture(t,{paths});
  const r=prepareReviewedStage({...a,mode:'stage'});
  assert.equal(r.manifestSha256,a.expected);
  assert.deepEqual(JSON.parse(readFileSync(join(a.to,'deployment.json'))),r.marker);
  assert.equal(readFileSync(join(a.to,'.nojekyll')).length,0);
  assert.equal(readdirSync(a.to,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).length,paths.length+3);
 }
});
test('explicit full 11-file profile with reviewed digest preserves exact asset contents',t=>{
 const a=fixture(t,{paths:[...nine,vectorJs,vectorCss],profile:SPLIT_PROFILE});
 const r=prepareReviewedStage({...a,mode:'deploy',expectedManifest:a.expected});
 assert.equal(r.manifestSha256,a.expected);
 assert.deepEqual(readFileSync(join(a.to,vectorJs)),readFileSync(join(a.from,vectorJs)));
 assert.deepEqual(readFileSync(join(a.to,vectorCss)),readFileSync(join(a.from,vectorCss)));
 assert(!existsSync(join(a.to,'.vite')));
});
test('rejects immutable manifest pin mismatch without creating output',t=>{
 const a=fixture(t);
 assert.throws(()=>prepareReviewedStage({...a,mode:'deploy',expectedManifest:'0'.repeat(64)}),/reviewed manifest/);
 assert(!existsSync(a.to));
});
test('rejects unknown, partial, undeclared optional and second optional files without writing',t=>{
 for(const f of [
  {paths:[...nine,vectorJs,vectorCss]},
  {paths:[...nine,vectorJs],profile:SPLIT_PROFILE},
  {paths:[...base,...market,vectorJs,vectorCss],profile:SPLIT_PROFILE},
  {paths:[...nine,vectorJs,vectorCss,'assets/Other-online.js'],profile:SPLIT_PROFILE},
  {paths:nine,profile:'some-other-profile'},
 ]){
  const a=fixture(t,f);
  assert.throws(()=>prepareReviewedStage({...a,mode:'stage'}),/inventory|stylesheet|css asset|Unknown asset profile/);
  assert(!existsSync(a.to));
 }
});
test('rejects even a known path with forged bytes, symlink or raw source asset',t=>{
 const a=fixture(t,{paths:[...nine,vectorJs,vectorCss],profile:SPLIT_PROFILE});
 const work=()=>prepareReviewedStage({...a,mode:'stage'});
 const source=join(a.from,vectorJs),original=readFileSync(source);
 writeFileSync(source,'x'.repeat(original.length));assert.throws(work,/Asset mismatch/);
 writeFileSync(source,original);
 symlinkSync(source,join(a.from,'assets','unexpected.js'));
 assert.throws(work,/non-regular/);rmSync(join(a.from,'assets','unexpected.js'));
 writeFileSync(join(a.from,'data','not-public.json'),'{}');assert.throws(work,/packaged artifact inventory/);
 assert(!existsSync(a.to));
});
test('split literal shell refuses early preload even when modified HTML hash is pinned',t=>{
 const a=fixture(t,{paths:[...nine,vectorJs,vectorCss],profile:SPLIT_PROFILE,
   index:vettedPrototypeIndex({entryJs,entryCss}).replace('</head>','<link rel="modulepreload" href="./'+vectorJs+'"></head>')});
 assert.throws(()=>prepareReviewedStage({...a,mode:'deploy',expectedManifest:a.expected}),/reviewed split shell/);
 assert(!existsSync(a.to));
});
test('split rejects duplicate JSON keys rather than interpreting them as one',t=>{
 const a=fixture(t,{paths:[...nine,vectorJs,vectorCss],profile:SPLIT_PROFILE});
 const f=join(a.from,'build-manifest.json');
 const old=readFileSync(f,'utf8');
 const modified=old.replace('"algorithm": "sha256",','"algorithm": "sha1",\n  "algorithm": "sha256",');
 writeFileSync(f,modified);assert.throws(()=>prepareReviewedStage({...a,mode:'deploy',expectedManifest:hash(modified)}),/canonical builder encoding/);
 assert(!existsSync(a.to));
});
test('stage refuses wrong mode pins and unknown canonical release ID',t=>{
 const a=fixture(t);
 assert.throws(()=>prepareReviewedStage({...a,mode:'stage',expectedManifest:a.expected}),/parameters/);
 a.manifest.releaseId='integrated-mismatch';a.writeManifest();
 assert.throws(()=>prepareReviewedStage({...a,mode:'stage'}),/Evidence release mismatch/);
});

test('market-free profile stages exactly six assets and refuses each retired public projection',t=>{
 const retained=[...base,vectorJs,vectorCss];
 const a=fixture(t,{paths:retained,profile:MARKET_FREE_PROFILE});
 const r=prepareReviewedStage({...a,mode:'deploy',expectedManifest:a.expected});
 assert.equal(r.manifestSha256,a.expected);
 assert.equal(readdirSync(a.to,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).length,9);
 for(const path of [...market,ndc]){
  const b=fixture(t,{paths:[...retained,path],profile:MARKET_FREE_PROFILE});
  assert.throws(()=>prepareReviewedStage({...b,mode:'stage'}),/inventory/);
  assert(!existsSync(b.to));
 }
});
