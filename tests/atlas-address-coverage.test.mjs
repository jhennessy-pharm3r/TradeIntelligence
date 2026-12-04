import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyAtlasAddresses} from '../src/atlas/atlas-address-coverage.ts';
import {selectAtlasCohort} from '../src/atlas/geographic-atlas-model.ts';
import {mdallReleaseWithSameCompanyWitness as pin} from '../src/mapped-business-address.ts';
import {readFileSync} from 'node:fs';
import {validateRelease} from '../src/model.ts';
const release=validateRelease(JSON.parse(readFileSync('public/data/release.json','utf8')));

const scope={page:'organization',q:'',jurisdiction:'',record:''};
const counts=(route=scope,country='',hash=pin)=>{
  const layers=selectAtlasCohort(release,route,country,hash);
  const filed=layers.find(l=>l.id==='filed-address').inCountry;
  const mapped=layers.find(l=>l.id==='mapped-business-address').inCountry;
  return {mapped,...classifyAtlasAddresses(filed,mapped)};
};

test('exact frozen FDA address classifications do not add the independent French registry-seat point',()=>{
  const {mapped,count,status}=counts();
  assert.deepEqual(count,{civic:2,filed:5,unresolved:2});
  assert.deepEqual([...status].filter(([,result])=>result==='civic').map(([id])=>id).sort(),
    ['fda-facility-3001573851','fda-facility-3003943960']);
  assert.ok(mapped.some(row=>row.id==='fr-sirene-30515140900136'));
  assert.ok(!status.has('fr-sirene-30515140900136'));
});

test('coverage stays within country, evidence jurisdiction, and release-pinned admission',()=>{
  assert.deepEqual(counts(scope,'DE').count,{civic:1,filed:0,unresolved:0});
  assert.deepEqual(counts({...scope,jurisdiction:'FR'},'FR').count,{civic:0,filed:0,unresolved:0});
  assert.deepEqual(counts({...scope,q:'3002806856'}).count,{civic:0,filed:0,unresolved:1});
  assert.deepEqual(counts(scope,'','incompatible-release').count,{civic:0,filed:7,unresolved:2});
});

test('name equality, country disagreement, marker ID mismatch and duplicate candidate IDs cannot supply a civic match',()=>{
  const row={id:'fda-facility-test',country:'FR',label:'same name'};
  const point=(id=row.id,country=row.country,pointId=id)=>({id,country,label:row.label,point:{id:pointId}});
  for(const candidates of [[point('fr-sirene-test')],[point(row.id,'US')],[point(row.id,'FR','other')],[point(),point()]]){
    assert.deepEqual(classifyAtlasAddresses([row],candidates).count,{civic:0,filed:1,unresolved:0});
  }
  assert.deepEqual(classifyAtlasAddresses([{...row,country:null}],[point(row.id,null)]).count,{civic:0,filed:0,unresolved:1});
});
