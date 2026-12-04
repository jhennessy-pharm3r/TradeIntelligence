import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assertAssetInventory, isSplitProfile, verifyViteGraph, verifySplitIndex } from './asset-profiles.mjs';
const args=process.argv.slice(2);
if(args.length!==0&&!(args.length===2&&args[0]==='--profile'&&isSplitProfile(args[1])))throw Error('Unknown build profile arguments');
const profile=args[1];
const into = 'dist';
function collect(path=''){
  return readdirSync(join(into,path),{withFileTypes:true}).flatMap(e=>{
    const p=path?path+'/'+e.name:e.name;
    if(e.isSymbolicLink()) throw Error('Symlink not allowed in public build '+p);
    return e.isDirectory()?collect(p):[p];
  });
}
let graph;
if(isSplitProfile(profile)){
  const privateDir=join(into,'.vite'),privateFile=join(privateDir,'manifest.json');
  if(!lstatSync(privateDir).isDirectory()||!lstatSync(privateFile).isFile()||readdirSync(privateDir).join()!=='manifest.json')
    throw Error('Unexpected private build graph inventory');
  const bytes=readFileSync(privateFile);
  if(bytes.length<1||bytes.length>128*1024)throw Error('Private graph size is unexpected');
  graph=JSON.parse(bytes.toString('utf8'));
  // Only the compiler-generated metadata file is removed from the new dist.
  unlinkSync(privateFile);
  rmdirSync(privateDir);
}
const files=collect().filter(p=>p!=='build-manifest.json').sort();
const entries=assertAssetInventory(files,profile);
if(isSplitProfile(profile)){
  verifyViteGraph(graph,entries);
  verifySplitIndex(readFileSync(join(into,'index.html'),'utf8'),entries);
}else if(files.length!==9)throw Error('Expected complete immutable data inventory in the active build');
const release=JSON.parse(readFileSync(join(into,'data/release.json'),'utf-8'));
if(typeof release.releaseId!=='string'||!/^[a-z0-9][a-z0-9-]{0,127}$/.test(release.releaseId))throw Error('Unknown public evidence release ID');
const manifest={releaseId:release.releaseId,algorithm:'sha256',...(isSplitProfile(profile)?{assetProfile:profile}:{}),assets:Object.fromEntries(files.map(p=>{
 const bytes=readFileSync(join(into,p));
 // S0: keep the original generic example receipt and model in research, not public bytes.
 for(const marker of ['uk-defra-ordinary-packaging-examples','ordinary-packaging-material-examples.v1','public-material-evidence.v1']){
   if(bytes.includes(marker))throw Error('Retired generic material fixture in public asset '+p+': '+marker);
 }
 if(bytes.length<1||bytes.length>16*1024*1024)throw Error('Unexpected asset byte length: '+p);
 return [p,{sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length}];
}))};
writeFileSync(join(into,'build-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
