import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const into = 'dist';
function collect(path=''){
  return readdirSync(join(into,path),{withFileTypes:true}).flatMap(e=>{
    const p=path?path+'/'+e.name:e.name;
    if(e.isSymbolicLink()) throw Error('Symlink not allowed in public build '+p);
    return e.isDirectory()?collect(p):[p];
  });
}
const files=collect().filter(p=>p!=='build-manifest.json').sort();
const marketAssets=["data/market-index.json","data/market-2026-08.json","data/market-2026-09.json","data/market-2026-10.json","data/market-ndc-index.json"];
const allowed=p=>marketAssets.includes(p)||p==='index.html'||p==='data/release.json'||/^assets\/index-[a-zA-Z0-9_-]+\.(js|css)$/.test(p);
if(files.length!==9||!marketAssets.every(p=>files.includes(p))||!files.every(allowed)||!files.includes('index.html')||!files.includes('data/release.json')||files.filter(p=>p.endsWith('.js')).length!==1||files.filter(p=>p.endsWith('.css')).length!==1) throw Error('Unexpected paths in public build: '+files.join(', '));
const release=JSON.parse(readFileSync(join(into,'data/release.json'),'utf-8'));
const manifest={releaseId:release.releaseId,algorithm:'sha256',assets:Object.fromEntries(files.map(p=>{
 const bytes=readFileSync(join(into,p));return [p,{sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length}];
}))};
writeFileSync(join(into,'build-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
