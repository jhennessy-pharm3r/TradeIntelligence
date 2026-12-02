import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {supportingAccessGudidEvidence,supportingAccessGudidMode} from '../src/accessgudid-destiny.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';

const load=path=>readFileSync(new URL(path,import.meta.url));
const source=load('../lanes/d-i-accessgudid-destiny/receipt.json');
const receipt=JSON.parse(source);
const release=validateRelease(JSON.parse(load('../public/data/release.json')));
const on=parseRoute('#/products?country=US');
const destinyEvidence=route=>supportingAccessGudidEvidence(route).find(r=>r.identity.primaryDi===receipt.identity.primaryDi);

test('Destiny supporting projection retains only the one reviewed exact label and its own source facts',()=>{
  assert.equal(createHash('sha256').update(source).digest('hex'),'802ebf956f537057fe8421d5a2e95e4172f297275c35a4d7468909197d9aff0e');
  const row=destinyEvidence(on);
  const {di,record_key:key}=receipt.captures;
  assert.equal(di.sha256,key.sha256);
  assert.deepEqual(row,{identity:receipt.identity,publisher:receipt.publisher,observedOn:receipt.capturedOnUtc,termsUrl:receipt.references.terms,
    access:{diUrl:di.url,keyUrl:key.url,locator:di.locator,bytes:di.bytes,sha256:di.sha256}});
  assert.equal(row.identity.reportedLabeler,'TCOAG IRELAND LIMITED');
  assert.equal(row.identity.catalogNumber,null);
  assert.equal(row.identity.devicePublishDate,'2016-09-12');
  assert.equal(row.identity.publicVersionDate,'2026-01-07');
  assert.ok(!release.sources.some(s=>[di.url,key.url].includes(s.url)));
  assert.ok(!release.claims.some(c=>c.originalId===row.identity.primaryDi||c.udiScope?.publicRecordKey===row.identity.publicDeviceRecordKey));
});

test('literal filter and country stay scoped without alias/canonical, licence, partner or export joins',()=>{
  for(const q of [' 05391521421081 ','615EAF5A-E567-46DB-9CB0-291253395B04','TCOAG IRELAND LIMITED','destiny max analyzer',
    'M01000','2016-09-12','2026-01-07','GS1'])assert.ok(destinyEvidence({...on,q}),q);
  for(const q of ['Tcoag Ireland Ltd','diagnostica stago','05391521421082','03607450589894','K212183','compatibility'])assert.equal(destinyEvidence({...on,q}),undefined,q);
  for(const s of [{page:'organization'},{page:'partners'},{page:'evidence'},{page:'trade'},{page:'overview'},
    {page:'regulation'},{jurisdiction:'CA'},{jurisdiction:'IE'},{record:'gudid-03607450589894'}]){
    assert.equal(supportingAccessGudidMode({...on,...s}),'none');
    assert.equal(destinyEvidence({...on,...s}),undefined);
  }
  assert.equal(supportingAccessGudidMode({...on,jurisdiction:''}),'entry');
  assert.equal(destinyEvidence({...on,jurisdiction:''}),undefined);
  for(const q of [receipt.identity.primaryDi,receipt.identity.publicDeviceRecordKey]){
    assert.deepEqual(selectClaims(release,{...on,q}),[]);
    assert.deepEqual(evidenceExportRows(release,{...on,page:'evidence',q}),[]);
  }
});
