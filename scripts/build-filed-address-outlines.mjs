/** Deterministic offline derivation of the four presentation-only path strings. */
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {boundaryOutlines} from '../src/filed-address-country-outlines.ts';

const original=new URL('../lanes/cim-public-country-boundary/country-boundaries.geojson',import.meta.url);
const reviewed='55f7f5963bf7f929597d8ad05dbfdd3f708b05556047cdc72c2504d4f5af5baf';
const output=new URL('../src/filed-address-country-outlines.runtime.json',import.meta.url);
const countries=['DE','FR','IE','US'];

export function generateFiledAddressOutlines(raw){
  if(createHash('sha256').update(raw).digest('hex')!==reviewed)
    throw Error('Reviewed Natural Earth input changed; independent review required.');
  const paths=boundaryOutlines(JSON.parse(raw));
  if(paths.size!==countries.length||countries.some(code=>!paths.has(code)))
    throw Error('Reviewed filed-address outline keys did not reconcile.');
  return JSON.stringify(Object.fromEntries(countries.map(code=>[code,paths.get(code)])),null,2)+'\n';
}

if(import.meta.main){
  const mode=process.argv[2];
  if(!['--check','--write'].includes(mode)||process.argv.length!==3)
    throw Error('Choose exactly one of --check or --write.');
  const generated=generateFiledAddressOutlines(readFileSync(original));
  if(mode==='--write')writeFileSync(output,generated);
  else if(readFileSync(output,'utf8')!==generated)
    throw Error('Checked outline paths differ from the deterministic reviewed projection.');
}
