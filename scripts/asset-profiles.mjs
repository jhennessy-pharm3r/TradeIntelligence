/* Finite public asset shapes. No path selection from unvalidated manifest data. */
const base=['index.html','data/release.json'];
const market=['data/market-index.json','data/market-2026-08.json','data/market-2026-09.json','data/market-2026-10.json'];
const ndc='data/market-ndc-index.json';
const dynamic='src/atlas/OnlineAtlasMap.tsx';
const byPattern=(prefix,ext)=>new RegExp('^assets/'+prefix+'-[A-Za-z0-9_-]+\\.'+ext+'$');
export const SPLIT_PROFILE='deferred-online-atlas-v1';
// Earlier split profile remains supported for exact rollback verification.
export const MARKET_FREE_PROFILE='market-free-online-atlas-v1';
export const isSplitProfile=profile=>profile===SPLIT_PROFILE||profile===MARKET_FREE_PROFILE;
const equalKeys=(value,expected)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&exact(Object.keys(value),expected);
const exact=(a,b)=>a.length===b.length&&new Set(a).size===a.length&&b.every(x=>a.includes(x));
const exactArray=(a,b)=>Array.isArray(a)&&exact(a,b);
function matching(paths,stem,ext){
 const found=paths.filter(p=>byPattern(stem,ext).test(p));
 if(found.length!==1)throw Error('Expected exactly one '+stem+' '+ext+' asset');
 return found[0];
}
export function assertAssetInventory(paths,profile=undefined){
 if(profile!==undefined&&!isSplitProfile(profile))throw Error('Unknown asset profile');
 if(!Array.isArray(paths)||paths.some(x=>typeof x!=='string'))throw Error('Expected path array');
 const app=matching(paths,'index','js'),css=matching(paths,'index','css');
 if(profile===undefined){
  const known=[...base,app,css];
  const strict=[known,[...known,...market],[...known,...market,ndc]];
  if(!strict.some(x=>exact(paths,x)))throw Error('Unexpected legacy inventory');
  return {entryJs:app,entryCss:css};
 }
 const vectorJs=matching(paths,'OnlineAtlasMap','js'),vectorCss=matching(paths,'OnlineAtlasMap','css');
 const data=profile===MARKET_FREE_PROFILE?base:[...base,...market,ndc];
 if(!exact(paths,[...data,app,css,vectorJs,vectorCss]))throw Error('Unexpected vector inventory');
 return {entryJs:app,entryCss:css,vectorJs,vectorCss};
}
export function verifyViteGraph(graph,n){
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
export function verifySplitIndex(index,n){
 if(typeof index!=='string'||index.replace(/>[\t\n\f\r ]+</g,'><').replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g,'')!==vettedPrototypeIndex(n))
  throw Error('Unexpected index entry behavior: not the reviewed split shell');
}
