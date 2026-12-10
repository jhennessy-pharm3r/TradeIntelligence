import assert from 'node:assert/strict';
import {test} from 'node:test';
import {evidenceJurisdictionOptions} from '../src/evidence-jurisdiction-options.ts';

test('Products suggests only integrated supporting readers, never duplicating published jurisdictions',()=>{
  const input=['US',null,'US','CA','VN'];
  assert.deepEqual(evidenceJurisdictionOptions(input,'products','TW'),
    {published:['CA','US','VN'],supporting:['AR','AU','BE','BR','CH','CL','CO','CZ','EE','ES','FR','GB','IE','IT','JP','MY','NL','NZ','RO','TW'],retained:null});
  assert.deepEqual(input,['US',null,'US','CA','VN']);
});

test('other views preserve active deep-link selection but cannot suggest a Products-only country',()=>{
  for(const page of ['overview','trade','partners','evidence']){
    assert.deepEqual(evidenceJurisdictionOptions(['US',null],page,''),
      {published:['US'],supporting:[],retained:null});
    assert.deepEqual(evidenceJurisdictionOptions(['US'],page,'TW'),
      {published:['US'],supporting:[],retained:'TW'});
  }
  assert.equal(evidenceJurisdictionOptions(['US'],'products','AU').retained,null);
  assert.ok(evidenceJurisdictionOptions(['US'],'regulation','AU').supporting.includes('AU'));
  assert.ok(evidenceJurisdictionOptions(['US'],'regulation','NZ').supporting.includes('NZ'));
  assert.equal(evidenceJurisdictionOptions(['US'],'trade','AU').retained,'AU');
  assert.equal(evidenceJurisdictionOptions(['US'],'products','NZ').retained,null);
  assert.ok(evidenceJurisdictionOptions(['US'],'products','NZ').supporting.includes('NZ'));
  assert.equal(evidenceJurisdictionOptions(['US'],'products','US').retained,null);
});

test('Chile appears only in the two actual reader routes and does not duplicate a published option',()=>{
  assert.deepEqual(evidenceJurisdictionOptions(['US'],'organization','CL'),{published:['US'],supporting:['AR','CL','CZ','ES','FR','IT'],retained:null});
  assert.deepEqual(evidenceJurisdictionOptions(['US','CL'],'organization','CL'),{published:['CL','US'],supporting:['AR','CZ','ES','FR','IT'],retained:null});
  assert.equal(evidenceJurisdictionOptions(['US'],'trade','CL').retained,'CL');
});

test('Czechia is a supporting jurisdiction only where the exact order reader is available',()=>{
  for(const page of ['products','organization'])assert.ok(evidenceJurisdictionOptions(['US'],page,'CZ').supporting.includes('CZ'));
  assert.deepEqual(evidenceJurisdictionOptions(['CZ','US'],'organization','CZ'),{published:['CZ','US'],supporting:['AR','CL','ES','FR','IT'],retained:null});
  assert.equal(evidenceJurisdictionOptions(['US'],'trade','CZ').retained,'CZ');
});

test('Quantra laboratory jurisdictions appear once only where the supporting reader is integrated',()=>{
  const products=evidenceJurisdictionOptions(['FR','US'],'products','EE');
  assert.ok(products.published.includes('FR'));
  assert.ok(!products.supporting.includes('FR'));
  assert.ok(products.supporting.includes('EE'));
  assert.ok(products.supporting.includes('GB'));
  assert.equal(products.retained,null);
  for(const page of ['regulation','trade','organization','evidence']){
    const other=evidenceJurisdictionOptions(['US'],page,'');
    assert.ok(!other.supporting.includes('EE'));
    assert.equal(other.supporting.includes('GB'),page==='regulation');
  }
});

test('Free Protein S source jurisdictions are offered on both reader routes, but never twice',()=>{
  for(const page of ['products','regulation']){
    const options=evidenceJurisdictionOptions(['US','GB'],page,'NL');
    assert.ok(options.supporting.includes('NL')&&options.supporting.includes('CH'));
    assert.ok(!options.supporting.includes('GB')&&!options.supporting.includes('US'));
    assert.equal(options.retained,null);
  }
  assert.equal(evidenceJurisdictionOptions(['US'],'trade','NL').retained,'NL');
});

test('the organization research and framework reader adds France without duplicating a published country',()=>{
 const scoped=evidenceJurisdictionOptions(['FR','US'],'organization','FR');
 assert.ok(scoped.published.includes('FR'));
 assert.ok(!scoped.supporting.includes('FR')&&!scoped.supporting.includes('US'));
 assert.ok(evidenceJurisdictionOptions(['US'],'organization','FR').supporting.includes('FR'));
});

test('Malaysia is suggested only where matching registration readers appear',()=>{
 for(const page of ['products','regulation']){
   assert.ok(evidenceJurisdictionOptions(['US'],page,'MY').supporting.includes('MY'));
   const known=evidenceJurisdictionOptions(['MY','US'],page,'MY');
   assert.ok(known.published.includes('MY')&&!known.supporting.includes('MY'));
   assert.equal(known.retained,null);
 }
 assert.equal(evidenceJurisdictionOptions(['US'],'organization','MY').retained,'MY');
 assert.equal(evidenceJurisdictionOptions(['US'],'trade','MY').retained,'MY');
});
