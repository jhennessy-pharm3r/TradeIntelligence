import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {evidenceExportRows,EVIDENCE_EXPORT_FIELDS} from '../src/evidence-export.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {accessGudiDOptions,equipmentOptionReceiptPin,udiClaim,udiSource} from '../src/udi-policy.ts';

const read=p=>readFileSync(new URL(p,import.meta.url));
const load=()=>JSON.parse(read('../public/data/release.json'));
const pin=read('../'+equipmentOptionReceiptPin.path);
const receipt=JSON.parse(pin);
const r=validateRelease(load());
const all=receipt.records.map(x=>x.identity.primaryDi);
const newIds=new Set(all.map(di=>'gudid-'+di));
const sha=b=>createHash('sha256').update(b).digest('hex');

test('prior 107 claims, 37 sources and five inputs preserve exact field identity and ordering',()=>{
  assert.equal(sha(JSON.stringify(r.claims.slice(0,110).filter(c=>!newIds.has(c.id)))),'1213a8c9b3d2e65496a009b20a726a0e4ad97aa120622de82eec0be9733ef9f2');
  assert.equal(sha(JSON.stringify(r.sources.slice(0,40).filter(s=>!newIds.has(s.id)))),'fa48e9a3083f371ea51351ccc758ac6f1f03fd0b816019c1bebc033ed90723cb');
  assert.equal(sha(JSON.stringify(r.inputs.slice(0,6).filter(p=>p.path!==equipmentOptionReceiptPin.path))),'baef855a51f23da30cf96832a89fc5adf5dd485c01f45059f8a0cd75c7eb9c2e');
  assert.deepEqual(r.inputs[5],equipmentOptionReceiptPin);
  assert.equal(sha(pin),equipmentOptionReceiptPin.sha256);
  assert.equal(r.claims.length,122);
  assert.equal(r.sources.length,50);
  assert.equal(r.receipt.downloaded,37);
  const udi=r.claims.filter(c=>c.udiScope);
  assert.equal(new Set(udi.map(c=>c.originalId)).size,11);
  assert.equal(new Set(udi.map(c=>c.udiScope.publicRecordKey)).size,11);
});

test('three literal identities each retain one official same-issuer source, a null and no commercial or other record link',()=>{
  for(const {identity:i,captures} of receipt.records){
    const id='gudid-'+i.primaryDi,c=r.claims.find(c=>c.id===id),s=r.sources.find(s=>s.id===id);
    assert.deepEqual(c,udiClaim(accessGudiDOptions[i.primaryDi]));
    assert.deepEqual(s,udiSource(accessGudiDOptions[i.primaryDi]));
    assert.equal(c.udiScope.brand,i.brand);
    assert.equal(c.udiScope.model,i.versionModelNumber);
    assert.equal(c.udiScope.catalogNumber,null);
    assert.equal(c.relatedKey,'');
    assert.equal(c.facilityClaimId,'');
    assert.equal(c.udiScope.publicRecordKey,i.publicDeviceRecordKey);
    assert.equal(c.udiScope.publicVersionNumber,i.publicVersionNumber);
    assert.equal(s.url,captures.di.url);
    assert.equal(s.sha256,captures.di.sha256);
    assert.equal(s.sha256,captures.record_key.sha256);
    assert.ok(!r.sources.some(x=>x.url===captures.record_key.url));
    const route=q=>parseRoute('#/products?country=US&q='+q);
    assert.deepEqual(selectClaims(r,route(i.primaryDi)).map(c=>c.id),[id]);
    assert.deepEqual(selectClaims(r,route(i.publicDeviceRecordKey)).map(c=>c.id),[id]);
    for(const override of [{jurisdiction:'CA'},{jurisdiction:'FR'},{page:'organization'},{page:'trade'},{page:'partners'}]){
      assert.deepEqual(selectClaims(r,{...route(i.primaryDi),...override}),[]);
    }
    const [exported]=evidenceExportRows(r,{...route(i.primaryDi),page:'evidence'});
    assert.deepEqual(Object.keys(exported),[...EVIDENCE_EXPORT_FIELDS]);
    assert.equal(exported.claim_id,id);
    assert.ok(!('model' in exported||'udiScope' in exported||'catalogNumber' in exported));
  }
});

test('new exact source, null and record-key field reject identity drift or extra admitted source',()=>{
  const id='gudid-'+all[0];
  for(const mutate of [
    c=>c.udiScope.catalogNumber=c.udiScope.model, c=>delete c.udiScope.catalogNumber,
    c=>c.relatedKey=c.udiScope.model, c=>c.facilityClaimId='stago-lemgo-site',
    c=>c.udiScope.brand='STA Compact Max®', c=>c.udiScope.publicRecordKey=receipt.records[1].identity.publicDeviceRecordKey,
    c=>c.udiScope.publicVersionNumber++, c=>c.limit='Currently available.',
    (_,s)=>s.url=s.url.replace('?di=','?record_key='),
    (_,s)=>s.sha256='0'.repeat(64),
    (_,__,data)=>data.inputs.at(-1).sha256='0'.repeat(64),
    (_,s,data)=>data.sources.push({...s,id:'gudid-another-checked-source'}),
  ]) {
    const data=load();
    mutate(data.claims.find(c=>c.id===id),data.sources.find(s=>s.id===id),data);
    assert.throws(()=>validateRelease(data));
  }
});
