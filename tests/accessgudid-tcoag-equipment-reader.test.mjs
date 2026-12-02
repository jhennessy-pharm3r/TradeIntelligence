import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {supportingAccessGudidEvidence as evidence} from '../src/accessgudid-destiny.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';

const load=path=>readFileSync(new URL(path,import.meta.url));
const source=load('../lanes/d-i-accessgudid-tcoag-equipment/receipt.json');
const packet=JSON.parse(source);
const release=validateRelease(JSON.parse(load('../public/data/release.json')));
const scope=parseRoute('#/products?country=US');
const ids=['05391521421081','05391521421029','05391521421005','05391521421012'];
const matches=q=>evidence({...scope,q}).map(r=>r.identity.primaryDi);

test('the four prior independent cards retain all three #126 identities, locators and verified nulls without repository-only evidence',()=>{
  assert.equal(createHash('sha256').update(source).digest('hex'),'0332fbcf929e30c49b6556acd40e21559433f0b7b8e3b32e8ebeda29460fccf4');
  assert.deepEqual(matches('').slice(0,4),ids);
  assert.equal(matches('').length,6);
  assert.equal(new Set(evidence(scope).map(r=>r.identity.publicDeviceRecordKey)).size,6);
  assert.deepEqual(evidence(scope).slice(1,4),packet.records.map(({identity,captures:{di,record_key:key}})=>{
    assert.equal(di.sha256,key.sha256);
    assert.equal(di.bytes,key.bytes);
    assert.equal(identity.reportedLabeler,'TCOAG IRELAND LIMITED');
    assert.equal(identity.catalogNumber,null);
    assert.equal(identity.devicePublishDate,'2016-09-12');
    return {identity,publisher:packet.publisher,observedOn:packet.capturedOnUtc,termsUrl:packet.references.terms,
      access:{diUrl:di.url,keyUrl:key.url,locator:di.locator,bytes:di.bytes,sha256:di.sha256}};
  }));
  assert.equal(evidence(scope)[2].identity.brand,'KC® 1 Delta ');
});

test('exact identifiers/keys/model or literal fields filter separate cards; aliases and canonical scopes never join',()=>{
  for(const r of evidence(scope)){
    const i=r.identity;
    for(const q of [i.primaryDi,i.publicDeviceRecordKey.toUpperCase(),i.versionModelNumber])assert.deepEqual(matches(q),[i.primaryDi]);
    for(const q of [i.primaryDi,i.publicDeviceRecordKey]){
      assert.deepEqual(selectClaims(release,{...scope,q}),[]);
      assert.deepEqual(evidenceExportRows(release,{...scope,q,page:'evidence'}),[]);
    }
    assert.ok(!release.sources.some(s=>s.url===r.access.diUrl||s.url===r.access.keyUrl));
  }
  assert.deepEqual(matches('  TCOAG IRELAND LIMITED '),ids);
  assert.deepEqual(matches('2016-09-12'),ids);
  assert.deepEqual(matches('2018-03-29'),ids.slice(2));
  assert.deepEqual(matches('2026-01-07'),ids.slice(0,2));
  assert.deepEqual(matches('KC®'),ids.slice(2));
  for(const q of ['Tcoag Ireland Ltd','DIAGNOSTICA STAGO','05391521421006','KC 1 Delta','SKU','compatibility'])assert.deepEqual(matches(q),[],q);
  for(const s of [{page:'organization'},{page:'partners'},{page:'evidence'},{page:'trade'},{page:'overview'},
      {page:'regulation'},{jurisdiction:'CA'},{jurisdiction:'IE'},{jurisdiction:''},{record:'gudid-03607450589894'}]){
    assert.deepEqual(evidence({...scope,...s}),[]);
  }
});
