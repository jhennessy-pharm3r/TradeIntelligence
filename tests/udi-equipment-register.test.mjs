import test from 'node:test';
import assert from 'node:assert/strict';
import release from '../public/data/release.json' with {type:'json'};
import {udiRegister,udiRegisterScope} from '../src/udi-equipment-register.ts';

const route={page:'products',q:'',jurisdiction:'US',record:''};

test('one exact 18-pair cohort, 11 linked published claims and 7 supporting rows',()=>{
  const a=udiRegister(release,route);
  assert.equal(a.available,18);
  assert.equal(a.rows.length,18);
  assert.equal(new Set(a.rows.map(r=>r.identity.primaryDi)).size,18);
  assert.equal(new Set(a.rows.map(r=>r.identity.publicDeviceRecordKey)).size,18);
  assert.equal(a.rows.filter(r=>r.publishedClaimId).length,11);
  assert.equal(a.rows.filter(r=>r.access.keyUrl).length,7);
  assert.equal(udiRegisterScope.admitted+udiRegisterScope.scopeUnresolved+udiRegisterScope.excluded+udiRegisterScope.unassessed,udiRegisterScope.discoveryPairs);
  assert(a.rows.every(r=>/^[0-9a-f]{64}$/.test(r.access.sha256)));
});

test('new admitted instrument has both exact original selectors and a separate observed model',()=>{
  const di='03607450582307',key='9f0d0195-cd64-41d6-b391-425a3da26565';
  const [n]=udiRegister(release,{...route,q:di}).rows;
  assert.equal(n.identity.brand,'ST art®');
  assert.equal(n.identity.catalogNumber,null);
  assert.equal(n.identity.versionModelNumber,'58230');
  assert.equal(n.identity.publicDeviceRecordKey,key);
  assert.equal(n.sourceCode,'GKP');
  assert.equal(n.access.bytes,2705);
  assert.equal(n.publishedClaimId,undefined);
  assert.equal(udiRegister(release,{...route,q:key.toUpperCase()}).rows[0].identity.primaryDi,di);
  for(const q of ['036074505823','03607450582308','9f0d0195-cd64-41d6-b391-425a3da2','03607450589788','Tcoag Ireland Ltd'])
    assert.equal(udiRegister(release,{...route,q}).rows.length,0);
  assert.equal(udiRegister(release,{...route,q:di,jurisdiction:'FR'}).rows.length,0);
  assert.equal(udiRegister(release,{...route,q:di,record:'unknown'}).rows.length,0);
  const selected=udiRegister(release,route,'TCOAG IRELAND LIMITED');
  assert.equal(selected.rows.length,4);
  assert(selected.rows.every(r=>r.identity.reportedLabeler==='TCOAG IRELAND LIMITED'));
  assert.equal(udiRegister(release,route,'TCOAG IRELAND LTD').rows.length,0);
});

test('wrong admission pair or original source invalidates the combined roster instead of joining by brand',()=>{
  const selected=release.claims.find(c=>c.udiScope);
  for(const altered of [
    {...release,claims:release.claims.map(c=>c===selected?{...c,udiScope:{...c.udiScope,publicRecordKey:'0'.repeat(36)}}:c)},
    {...release,sources:release.sources.map(s=>s.id===selected.sourceId?{...s,sha256:null}:s)}
  ])assert.equal(udiRegister(altered,route).available,0);
});
