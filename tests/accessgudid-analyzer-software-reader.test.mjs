import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {supportingAccessGudidEvidence as evidence} from '../src/accessgudid-destiny.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';

const load=path=>readFileSync(new URL(path,import.meta.url));
const source=load('../lanes/d-i-accessgudid-hemosonics-equipment/receipt.json');
const receipt=JSON.parse(source);
const projection=JSON.parse(load('../src/accessgudid-analyzer-software.runtime.json'));
const release=validateRelease(JSON.parse(load('../public/data/release.json')));
const us=parseRoute('#/products?country=US');
const matches=q=>evidence({...us,q}).map(row=>row.identity.primaryDi);

test('two exact source identities are minimally projected as analyzer and software, not equivalence or extra devices',()=>{
  assert.equal(createHash('sha256').update(source).digest('hex'),'4936a0c0ea12c8bf824374c412cc7c88f51b552fc4b49390b3132e61959400ff');
  assert.deepEqual(projection,receipt.records.map(({identity:{scopeLabel,...identity},captures:{di,record_key:key}})=>{
    assert.equal(di.sha256,key.sha256);
    assert.equal(di.bytes,key.bytes);
    return {scopeLabel,identity,publisher:receipt.publisher,observedOn:receipt.capturedOnUtc,termsUrl:receipt.provenance.terms,
      access:{diUrl:di.url,keyUrl:key.url,locator:di.locator,bytes:di.bytes,sha256:di.sha256}};
  }));
  assert.equal(projection[0].identity.catalogNumber,null);
  assert.equal(projection[1].identity.catalogNumber,'KT-0039');
  assert.equal(projection[1].identity.versionModelNumber,'KT-0039');
  assert.deepEqual(projection.map(r=>r.scopeLabel),['analyzer','desktop viewer software']);
  assert.equal(new Set(evidence(us).map(r=>r.identity.primaryDi)).size,6);
  assert.equal(new Set(evidence(us).map(r=>r.identity.publicDeviceRecordKey)).size,6);
});

test('exact field lookup keeps pairs separate, brand may match both, nothing joins the canonical release or another scope',()=>{
  const ids=projection.map(r=>r.identity.primaryDi);
  for(const r of projection){
    const i=r.identity;
    for(const q of [i.primaryDi,i.publicDeviceRecordKey,i.versionModelNumber,i.devicePublishDate,i.publicVersionDate])
      assert.deepEqual(matches(q),[i.primaryDi]);
    for(const q of [i.primaryDi,i.publicDeviceRecordKey]){
      assert.deepEqual(selectClaims(release,{...us,q}),[]);
      assert.deepEqual(evidenceExportRows(release,{...us,q,page:'evidence'}),[]);
    }
    assert.ok(!release.sources.some(s=>s.url===r.access.diUrl||s.url===r.access.keyUrl));
  }
  assert.deepEqual(matches('Quantra QPlus System'),ids);
  assert.deepEqual(matches('HEMOSONICS, LLC'),ids);
  for(const q of ['HEMOSONICS LLC','00850003761038','00850003761108','03607450008876','10850003761043','Quantra Desktop Remote Viewer','compatibility'])
    assert.deepEqual(matches(q),[],q);
  for(const s of [{page:'organization'},{page:'partners'},{page:'evidence'},{page:'trade'},{jurisdiction:'CA'},
    {jurisdiction:''},{record:'gudid-03607450589894'}])
    assert.deepEqual(evidence({...us,...s,q:ids[0]}),[]);
});
