import test from 'node:test';
import assert from 'node:assert/strict';
import release from '../public/data/release.json' with {type:'json'};
import {udiRegister,udiRegisterScope} from '../src/udi-equipment-register.ts';

const route={page:'products',q:'',jurisdiction:'US',record:''};

test('one exact 17-pair cohort, 11 linked published claims and 6 supporting rows',()=>{
  const a=udiRegister(release,route);
  assert.equal(a.available,17);
  assert.equal(a.rows.length,17);
  assert.equal(new Set(a.rows.map(r=>r.identity.primaryDi)).size,17);
  assert.equal(new Set(a.rows.map(r=>r.identity.publicDeviceRecordKey)).size,17);
  assert.equal(a.rows.filter(r=>r.publishedClaimId).length,11);
  assert.equal(a.rows.filter(r=>r.access.keyUrl).length,6);
  const {admitted,scopeUnresolved,previouslyExcluded,operatorOnly,unassessed,discoveryPairs}=udiRegisterScope;
  assert.equal(admitted+scopeUnresolved+previouslyExcluded+operatorOnly+unassessed,discoveryPairs);
  assert(a.rows.every(r=>/^[0-9a-f]{64}$/.test(r.access.sha256)));
});

test('exact identity and literal labeler filters preserve distinct original proof',()=>{
  const di='05391521421081',key='615eaf5a-e567-46db-9cb0-291253395b04';
  const [n]=udiRegister(release,{...route,q:di}).rows;
  assert.equal(n.identity.brand,'Destiny MAX Analyzer');
  assert.equal(n.identity.catalogNumber,null);
  assert.equal(n.identity.versionModelNumber,'M01000');
  assert.equal(n.identity.publicDeviceRecordKey,key);
  assert.equal(n.access.bytes,2545);
  assert.equal(n.publishedClaimId,undefined);
  assert.equal(udiRegister(release,{...route,q:key.toUpperCase()}).rows[0].identity.primaryDi,di);
  for(const q of ['053915214210','05391521421082','615eaf5a-e567-46db-9cb0-291253395b0','0'.repeat(14),'Tcoag Ireland Ltd'])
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
