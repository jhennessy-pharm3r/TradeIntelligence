import assert from 'node:assert/strict';
import {test} from 'node:test';
import {evidenceJurisdictionOptions} from '../src/evidence-jurisdiction-options.ts';

test('Products suggests only integrated supporting readers, never duplicating published jurisdictions',()=>{
  const input=['US',null,'US','CA','VN'];
  assert.deepEqual(evidenceJurisdictionOptions(input,'products','TW'),
    {published:['CA','US','VN'],supporting:['BR','IT','NZ','TW'],retained:null});
  assert.deepEqual(input,['US',null,'US','CA','VN']);
});

test('other views preserve active deep-link selection but cannot suggest a Products-only country',()=>{
  for(const page of ['overview','organization','trade','partners','regulation','evidence']){
    assert.deepEqual(evidenceJurisdictionOptions(['US',null],page,''),
      {published:['US'],supporting:[],retained:null});
    assert.deepEqual(evidenceJurisdictionOptions(['US'],page,'TW'),
      {published:['US'],supporting:[],retained:'TW'});
  }
  assert.equal(evidenceJurisdictionOptions(['US'],'products','AU').retained,'AU');
  assert.equal(evidenceJurisdictionOptions(['US'],'products','NZ').retained,null);
  assert.ok(evidenceJurisdictionOptions(['US'],'products','NZ').supporting.includes('NZ'));
  assert.equal(evidenceJurisdictionOptions(['US'],'products','US').retained,null);
});
