import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {boundaryOutlines,filedCountryOutlineChoices} from '../src/filed-address-country-outlines.ts';
import {filedCountryChoices} from '../src/facility-country-coverage.ts';
import {selectFacilityEvidence} from '../src/fda-facility-evidence.ts';

const file=new URL('../lanes/cim-public-country-boundary/country-boundaries.geojson',import.meta.url);
const geometry=()=>JSON.parse(readFileSync(file));
const parent={page:'organization',q:'',jurisdiction:'US',record:''};
const choices=route=>filedCountryChoices(selectFacilityEvidence(route));
const keys=values=>values.map(x=>[x.key,x.count]);

test('outline choices use only exact scoped address countries, not detail, jurisdiction or unresolved',()=>{
  const outlines=boundaryOutlines(geometry());
  assert.equal(outlines.size,4);
  assert.deepEqual(keys(filedCountryOutlineChoices(choices(parent),outlines)),
    [['country:FR',2],['country:DE',1],['country:IE',1],['country:US',3]]);
  assert.deepEqual(keys(filedCountryOutlineChoices(choices({...parent,q:'DSRV'}),outlines)),[['country:US',1]]);
  assert.deepEqual(filedCountryOutlineChoices(choices({...parent,jurisdiction:'FR'}),outlines),[]);
  assert.deepEqual(filedCountryOutlineChoices(choices({...parent,q:'3009022753'}),outlines),[]);
  assert.deepEqual(filedCountryOutlineChoices([{key:'country:GF',count:1},{key:'country:FR',count:0}],outlines),[]);
});

test('projected local paths preserve every reviewed polygon and isolate the France inset',()=>{
  const rows=boundaryOutlines(geometry());
  for(const [key,count] of [['DE',1],['FR',2],['IE',1],['US',10]]){
    const row=rows.get(key);
    assert.equal(row.main.split('M').length-1,count);
    for(const path of [row.main,row.inset].filter(Boolean)){
      assert.match(path,/^(?:M[0-9.,L]+Z)+$/);
      for(const [,x,y] of path.matchAll(/([\d.]+),([\d.]+)/g)){
        assert.ok(Number(x)>=0&&Number(x)<=120&&Number(y)>=0&&Number(y)<=64);
      }
    }
    if(key==='FR')assert.equal(row.inset.split('M').length-1,1);
    else assert.equal(row.inset,undefined);
  }
});

test('wrong, unclosed, or missing geometry disables the optional outlines without widening scope',()=>{
  for(const edit of [
    g=>g.features.pop(),
    g=>g.features[0].properties.countryCode='GF',
    g=>g.features[0].geometry.coordinates[0].pop(),
    g=>g.features[1].geometry.coordinates.shift(),
    g=>g.features[0].geometry.type='Point',
    g=>g.features[0].geometry.coordinates[0][0]=[500,51],
    g=>g.features[0].properties.countryCode='IE',
  ]){
    const g=geometry();edit(g);assert.equal(boundaryOutlines(g).size,0);
  }
});
