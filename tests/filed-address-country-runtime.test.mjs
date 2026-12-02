import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {generateFiledAddressOutlines} from '../scripts/build-filed-address-outlines.mjs';
import {boundaryOutlines} from '../src/filed-address-country-outlines.ts';

const read=p=>readFileSync(new URL(p,import.meta.url));
const geo=read('../lanes/cim-public-country-boundary/country-boundaries.geojson');
const asset=read('../src/filed-address-country-outlines.runtime.json');
const projected=JSON.parse(asset);
const codes=['DE','FR','IE','US'];

test('checked browser outline bytes reproduce the original four SVG paths with no geographic payload',()=>{
  assert.equal(asset.toString(),generateFiledAddressOutlines(geo));
  assert.deepEqual(Object.keys(projected),codes);
  assert.deepEqual(projected,Object.fromEntries(boundaryOutlines(JSON.parse(geo))));
  assert.ok(asset.length<geo.length/2);
  for(const code of codes){
    assert.deepEqual(Object.keys(projected[code]).sort(),code==='FR'?['inset','main']:['main']);
    for(const path of Object.values(projected[code]))assert.match(path,/^(?:M[\d.,L]+Z)+$/);
  }
});

test('outline generator refuses even semantically equivalent unreviewed original bytes',()=>{
  assert.throws(()=>generateFiledAddressOutlines(Buffer.concat([geo,Buffer.from('\n')])),/independent review/);
});
