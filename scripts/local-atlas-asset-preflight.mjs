// Local release-contract experiment only. Not called by any build, release or deployment task.
import {createHash} from 'node:crypto';
import {lstatSync,readdirSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
const base=['index.html','data/release.json'];
const market=['data/market-index.json','data/market-2026-08.json','data/market-2026-09.json','data/market-2026-10.json'];
const ndc='data/market-ndc-index.json';
const dynamic='src/atlas/OnlineAtlasMap.tsx';
const cap=16*1024*1024;
const byPattern=(prefix,ext)=>new RegExp('^assets/'+prefix+'-[A-Za-z0-9_-]+\\.'+ext+'$');
const candidate='deferred-online-atlas-v1';
const equalKeys=(value,expected)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&exact(Object.keys(value),expected);
const exact=(a,b)=>a.length===b.length&&new Set(a).size===a.length&&b.every(x=>a.includes(x));
const digest=b=>createHash('sha256').update(b).digest('hex');
const exactArray=(a,b)=>Array.isArray(a)&&exact(a,b);
function matching(paths,stem,ext){
 const found=paths.filter(p=>byPattern(stem,ext).test(p));
 if(found.length!==1)throw Error('Expected exactly one '+stem+' '+ext+' asset');
 return found[0];
}
export function assertInventory(paths,profile='legacy'){
 if(profile!=='legacy'&&profile!==candidate)throw Error('Unknown asset profile');
 if(!Array.isArray(paths)||paths.some(x=>typeof x!=='string'))throw Error('Expected path array');
 const app=matching(paths,'index','js'),css=matching(paths,'index','css');
 if(profile==='legacy'){
  const known=[...base,app,css];
  const strict=[known,[...known,...market],[...known,...market,ndc]];
  if(!strict.some(x=>exact(paths,x)))throw Error('Unexpected legacy inventory');
  return {entryJs:app,entryCss:css};
 }
 const vectorJs=matching(paths,'OnlineAtlasMap','js'),vectorCss=matching(paths,'OnlineAtlasMap','css');
 if(!exact(paths,[...base,...market,ndc,app,css,vectorJs,vectorCss]))throw Error('Unexpected vector inventory');
 return {entryJs:app,entryCss:css,vectorJs,vectorCss};
}
function verifyViteGraph(graph,n){
 if(!equalKeys(graph,['index.html',dynamic]))throw Error('Expected only the main and declared online Atlas build entries');
 const i=graph['index.html'],v=graph[dynamic];
 if(!equalKeys(i,['file','name','src','isEntry','dynamicImports','css'])||
    i.file!==n.entryJs||i.src!=='index.html'||i.name!=='index'||i.isEntry!==true||
    !exactArray(i.dynamicImports,[dynamic])||!exactArray(i.css,[n.entryCss])||
    !equalKeys(v,['file','name','src','isDynamicEntry','imports','css'])||
    v.file!==n.vectorJs||v.src!==dynamic||v.name!=='OnlineAtlasMap'||v.isDynamicEntry!==true||
    !exactArray(v.imports,['index.html'])||!exactArray(v.css,[n.vectorCss]))throw Error('Unexpected private Vite entry graph');
}
function references(index,tag,key){
 const exp=new RegExp('<'+tag+'\\b[^>]*\\s'+key+'\\s*=\\s*["\\\']([^"\\\']+)["\\\'][^>]*>','gi');
 return [...index.matchAll(exp)].map(m=>m[1]);
}
// Deliberately constrain this experiment to the exact reviewed Vite-produced shell.
// The check does not parse or approve arbitrary HTML, attributes or executable code.
export function vettedPrototypeIndex({entryJs,entryCss}){
 return '<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="referrer" content="no-referrer">'+
   '<meta http-equiv="Content-Security-Policy" content="connect-src \'self\' https://tiles.openfreemap.org; img-src \'self\' data: blob: https://tiles.openfreemap.org; worker-src \'self\' blob:">'+
   '<meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="description" content="Pharm3r Global Trade Intelligence public evidence workbench">'+
   '<title>Pharm3r Global Trade Intelligence</title><script type="module" crossorigin src="./'+entryJs+'"></script>'+
   '<link rel="stylesheet" crossorigin href="./'+entryCss+'"></head><body><div id="root"></div></body></html>';
}
function readBounded(path,limit=cap){
 const stat=lstatSync(path);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size<1||stat.size>limit)throw Error('Expected regular bounded file');
 const bytes=readFileSync(path);
 if(bytes.length!==stat.size)throw Error('File changed during check');
 return bytes;
}
export function inspectAssetDirectory(dir,{profile='legacy',privateViteManifest}={}){
 const root=resolve(dir);
 if(!lstatSync(root).isDirectory())throw Error('Expected real directory');
 function walk(sub=''){
  return readdirSync(join(root,sub),{withFileTypes:true}).flatMap(e=>{
   const p=sub?sub+'/'+e.name:e.name;
   if(e.isDirectory()){
     if(p!=='data'&&p!=='assets')throw Error('Unexpected artifact directory');
     return walk(p);
   }
   if(!e.isFile()||e.isSymbolicLink())throw Error('Unexpected non-regular file');
   return [p];
  });
 }
 const paths=walk().sort();
 const includeExisting=paths.includes('build-manifest.json');
 if(profile!== 'legacy'&&includeExisting)throw Error('Prototype must not retain an existing public manifest');
 const publicPaths=paths.filter(x=>x!=='build-manifest.json');
 const n=assertInventory(publicPaths,profile);
 if(profile===candidate)verifyViteGraph(privateViteManifest,n);
 else if(privateViteManifest!==undefined)throw Error('No private manifest applies to legacy');
 const files=Object.fromEntries(publicPaths.map(p=>[p,readBounded(join(root,p))]));
 const index=files['index.html'].toString('utf8');
 if(!exact(references(index,'script','src'),['./'+n.entryJs])||!exact(references(index,'link','href'),['./'+n.entryCss]))
   throw Error('Unexpected index entry references');
 if(profile===candidate&&index.replace(/>\s+</g,'><').trim()!==vettedPrototypeIndex(n))
   throw Error('Unexpected index entry behavior: not the reviewed prototype shell');
 const release=JSON.parse(files['data/release.json'].toString('utf8'));
 if(typeof release.releaseId!=='string'||!/^[a-z0-9][a-z0-9-]{0,127}$/.test(release.releaseId))throw Error('Missing exact canonical release ID');
 const manifest={releaseId:release.releaseId,algorithm:'sha256',...(profile===candidate?{assetProfile:profile}:{}),
   assets:Object.fromEntries(publicPaths.map(p=>[p,{sha256:digest(files[p]),bytes:files[p].length}]))};
 const manifestBytes=Buffer.from(JSON.stringify(manifest,null,2)+'\n');
 if(includeExisting&&!manifestBytes.equals(readBounded(join(root,'build-manifest.json'),128*1024)))throw Error('Legacy existing manifest byte mismatch');
 return {status:'local-preflight-only',assets:publicPaths.length,assetProfile:profile,releaseId:release.releaseId,
   prospectiveManifestSha256:digest(manifestBytes),entrypoints:n,manifest};
}
function main(){
 const {values}=parseArgs({options:{dir:{type:'string'},profile:{type:'string'},'private-vite-manifest':{type:'string'}}});
 if(!values.dir||!values.profile)throw Error('Explicit local ./dist directory and asset profile required');
 const graph=values['private-vite-manifest']?JSON.parse(readBounded(values['private-vite-manifest'],128*1024).toString('utf8')):undefined;
 console.log(JSON.stringify(inspectAssetDirectory(values.dir,{profile:values.profile,privateViteManifest:graph}),null,2));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{main();}catch(err){console.error('Local preflight refused:',err.message); process.exitCode=1;}
}
