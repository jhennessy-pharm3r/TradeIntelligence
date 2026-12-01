import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const sha='dc90af3fda90a263f81aaf4d8402b1803224e369';
const paths=['rules.json','engine.mjs','screen.mjs','screen.test.mjs','verify-sources.mjs'];
for(const name of paths){
  const path='lanes/f/'+name;
  const source=execFileSync('git',['show',sha+':'+path]);
  if(!source.equals(readFileSync(path)))throw Error('FDA pinned input differs: '+path);
}
console.log('Verified '+paths.length+' exact F inputs from '+sha);
