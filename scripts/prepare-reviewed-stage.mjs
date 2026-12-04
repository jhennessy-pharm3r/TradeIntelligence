import {createHash} from 'node:crypto';
import {lstatSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertAssetInventory,isSplitProfile,verifySplitIndex} from './asset-profiles.mjs';

const metadataLimit=128*1024, assetLimit=16*1024*1024;
const sha=/^[a-f0-9]{64}$/, commit=/^[a-f0-9]{40}$/, release=/^[a-z0-9][a-z0-9-]{0,127}$/;
const has=(o,k)=>Object.hasOwn(o,k);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(o,k)=>object(o)&&Object.keys(o).length===k.length&&k.every(x=>has(o,x));
const digest=b=>createHash('sha256').update(b).digest('hex');
const utf8=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
function bounded(path,cap){
 const st=lstatSync(path);
 if(!st.isFile()||st.size<1||st.size>cap)throw Error('Unexpected artifact file type or byte count: '+path);
 const b=readFileSync(path);
 if(b.length!==st.size)throw Error('Artifact changed during read: '+path);
 return b;
}
function inventory(root,path=''){
 return readdirSync(join(root,path),{withFileTypes:true}).flatMap(e=>{
  const name=path?path+'/'+e.name:e.name;
  if(e.isDirectory()){
   if(name!=='assets'&&name!=='data')throw Error('Unexpected artifact directory: '+name);
   return inventory(root,name);
  }
  if(!e.isFile()||e.isSymbolicLink())throw Error('Unexpected non-regular artifact: '+name);
  return [name];
 });
}
function references(index,tag,attr){
 const exp=new RegExp('<'+tag+'\\b[^>]*\\s'+attr+'\\s*=\\s*["\\\']([^"\\\']+)["\\\'][^>]*>','gi');
 return [...index.matchAll(exp)].map(m=>m[1]);
}
export function prepareReviewedStage({from,to,mode,sourceCommit,expectedManifest}){
 const input=resolve(from), output=resolve(to);
 if(!lstatSync(input).isDirectory()||output===input||output.startsWith(input+'/'))
  throw Error('Invalid artifact input/output root');
 if(typeof sourceCommit!=='string'||!commit.test(sourceCommit)||!['stage','deploy'].includes(mode)||
    (mode==='stage'?expectedManifest!==undefined&&expectedManifest!=='':typeof expectedManifest!=='string'||!sha.test(expectedManifest)))
  throw Error('Invalid reviewed publication parameters');
 const names=inventory(input);
 const manifestBytes=bounded(join(input,'build-manifest.json'),metadataLimit);
 const manifestSha256=digest(manifestBytes),manifest=JSON.parse(utf8(manifestBytes));
 const profile=object(manifest)&&has(manifest,'assetProfile')?manifest.assetProfile:undefined;
 if(!exact(manifest,profile===undefined?['releaseId','algorithm','assets']:['releaseId','algorithm','assets','assetProfile'])||
    typeof manifest.releaseId!=='string'||!release.test(manifest.releaseId)||manifest.algorithm!=='sha256'||!object(manifest.assets))
  throw Error('Unexpected build manifest schema');
 if(mode==='deploy'&&manifestSha256!==expectedManifest)throw Error('Rebuilt artifact does not match reviewed manifest');
 if(isSplitProfile(profile)&&!manifestBytes.equals(Buffer.from(JSON.stringify(manifest,null,2)+'\n')))
   throw Error('Split profile manifest must be the exact canonical builder encoding');
 const expectedPaths=Object.keys(manifest.assets), entries=assertAssetInventory(expectedPaths,profile);
 const expectedFiles=new Set([...expectedPaths,'build-manifest.json']);
 if(names.length!==expectedFiles.size||names.some(name=>!expectedFiles.has(name)))
  throw Error('Unexpected packaged artifact inventory');
 const files=new Map([['build-manifest.json',manifestBytes]]);
 for(const path of expectedPaths){
  const m=manifest.assets[path];
  if(!exact(m,['bytes','sha256'])||!Number.isSafeInteger(m.bytes)||m.bytes<1||m.bytes>assetLimit||
     typeof m.sha256!=='string'||!sha.test(m.sha256))throw Error('Invalid asset manifest record: '+path);
  const bytes=bounded(join(input,path),m.bytes);
  if(bytes.length!==m.bytes||digest(bytes)!==m.sha256)throw Error('Asset mismatch: '+path);
  files.set(path,bytes);
 }
 const index=utf8(files.get('index.html'));
 if(isSplitProfile(profile))verifySplitIndex(index,entries);
 else{
  const scripts=references(index,'script','src'),css=references(index,'link','href');
  if(scripts.length!==1||scripts[0]!=='./'+entries.entryJs||css.length!==1||css[0]!=='./'+entries.entryCss)
   throw Error('Unexpected legacy index references');
 }
 if(JSON.parse(utf8(files.get('data/release.json'))).releaseId!==manifest.releaseId)
  throw Error('Evidence release mismatch');
 const marker={channel:'public-demo',source_commit:sourceCommit,demonstration_release:manifest.releaseId,build_manifest_sha256:manifestSha256};
 files.set('deployment.json',Buffer.from(JSON.stringify(marker,null,2)+'\n'));
 files.set('.nojekyll',Buffer.alloc(0));
 // Do not create an output until every exact input and release constraint checked.
 // Write the validated bytes, rather than reopening or following input paths.
 mkdirSync(output);
 for(const [file,bytes] of files){
  const name=join(output,file);
  mkdirSync(dirname(name),{recursive:true});
  writeFileSync(name,bytes,{flag:'wx'});
 }
 return {manifestSha256,marker};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const cfg=process.env;
 const r=prepareReviewedStage({from:'runtime/dist',to:'site',mode:cfg.MODE,sourceCommit:cfg.SOURCE,expectedManifest:cfg.EXPECTED});
 console.log('Reviewed candidate manifest SHA-256: '+r.manifestSha256);
 console.log(JSON.stringify(r.marker));
 if(cfg.GITHUB_OUTPUT)writeFileSync(cfg.GITHUB_OUTPUT,'manifest='+r.manifestSha256+'\n',{flag:'a'});
}
