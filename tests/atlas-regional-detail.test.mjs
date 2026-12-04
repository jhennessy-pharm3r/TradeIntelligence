import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
import {selectAtlasCohort,atlasLayerRules,atlasLayerIds} from '../src/atlas/geographic-atlas-model.ts';
import {readAtlasRegional,writeAtlasRegional,atlasWorkspacePermalink} from '../src/atlas/atlas-location.ts';
import {regionalContextInView} from '../src/atlas/regional-context.ts';
import {validateRelease} from '../src/model.ts';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const releaseBytes=readFileSync('public/data/release.json');
const release=validateRelease(JSON.parse(releaseBytes));
const base={page:'organization',record:'',q:'',jurisdiction:''};

test('regional projection admits only bounded noninteractive Natural Earth reference geometry',()=>{
  const bytes=readFileSync('src/atlas/natural-earth-regional.runtime.json');
  assert.equal(sha(bytes),'1c757d1324b2d8a5be607d3cdbea44643aa00e76aac6fbf5841537f10c7c3586');
  assert.ok(bytes.length<320000);
  const data=JSON.parse(bytes);
  assert.deepEqual(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.length])),{region:581,river:125,lake:227});
  for(const [kind,shapes] of Object.entries(data))for(const [name,paths] of shapes){
    assert.equal(typeof name,'string');assert.ok(paths.length);
    for(const path of paths){
      assert.ok(path.length>=2);
      for(let i=0;i<path.length;i++){
        const [lon,lat]=path[i];assert.ok(Number.isFinite(lon)&&Number.isFinite(lat)&&Math.abs(lon)<=180&&Math.abs(lat)<=90);
        assert.ok(i===0||Math.abs(path[i-1][0]-lon)<180);
      }
      if(kind==='lake'){assert.ok(path.length>=4);assert.deepEqual(path[0],path.at(-1));}
    }
  }
  const de={west:5,east:15,south:47,north:56};
  assert.deepEqual(regionalContextInView(3.75,de),[]);
  assert.ok(regionalContextInView(4,de).some(row=>row.kind==='river'&&row.name==='Rhine'));
  assert.ok(!regionalContextInView(4,de).some(row=>row.name.includes('Lemgo')));
  assert.deepEqual(regionalContextInView(5,{west:-142,east:-132,south:-17,north:-10}),[]);
});

test('role rules admit only the three exact administrative point IDs and no unassessed geographic layers',()=>{
  const layers=selectAtlasCohort(release,base,'',sha(releaseBytes));
  const retained=['filed-address','mapped-business-address','market-register','reported-market-role','refusal-jurisdiction',
    'operating-site','manufacturing-site','research-site','logistics-site','external-partner','company-trade','company-export',
    'upstream-reported','hazard'];
  assert.deepEqual(atlasLayerIds,retained);
  assert.deepEqual(layers.map(layer=>layer.id),retained);
  assert.equal(Object.hasOwn(atlasLayerRules,'national-context'),false);
  assert.equal(new Set(Object.values(atlasLayerRules).map(r=>r.role)).size,atlasLayerIds.length);
  assert.deepEqual(layers.flatMap(l=>l.rows).filter(r=>r.point).map(r=>r.id).sort(),
    ['fda-facility-3001573851','fda-facility-3003943960','fr-sirene-30515140900136']);
  for(const l of layers.filter(l=>l.rule.geometry==='none')){
    assert.equal(l.state,'not-assessed');
    assert.equal(l.rows.length,0);
    assert.match(l.rule.criterion,/location|line|record|identity|source/i);
  }
  const geographyOnly=selectAtlasCohort(release,base,'DE',sha(releaseBytes));
  assert.equal(geographyOnly.find(l=>l.id==='mapped-business-address').inCountry.length,1);
  const sourceJurisdiction=selectAtlasCohort(release,{...base,jurisdiction:'DE'},'DE',sha(releaseBytes));
  assert.equal(sourceJurisdiction.find(l=>l.id==='mapped-business-address').inCountry.length,0);
});

test('public basemap setting is fixed enum independent of private URL input',()=>{
  const original='#/overview?at-atlas-view=workspace&geo=DE&q=GLOBAL&at-atlas-search=ATLAS';
  const outline=writeAtlasRegional(original,false);
  assert.equal(readAtlasRegional(outline),false);
  assert.equal(writeAtlasRegional(outline,true),original);
  assert.equal(readAtlasRegional(outline+'&at-atlas-basemap=outline'),true);
  assert.equal(readAtlasRegional(outline.replace('outline','PRIVATE')),true);
  assert.equal(atlasWorkspacePermalink('https://example.test/?outer=PRIVATE'+outline,''),
    'https://example.test/#/overview?geo=DE&at-atlas-view=workspace&at-atlas-basemap=outline');
});
