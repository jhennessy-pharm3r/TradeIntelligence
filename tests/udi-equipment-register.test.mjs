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

test('only the four already-verified canonical equipment pairs gain separately attributed key proof',async()=>{
 const {default:receipt}=await import('../lanes/d-i-accessgudid-equipment/receipt.json',{with:{type:'json'}});
 const {rows,available}=udiRegister(release,route);
 assert.equal(available,17);
 const proofs=rows.filter(row=>row.publicRecordKeyProof);
 assert.equal(proofs.length,4);
 for(const {identity,captures} of receipt.records){
  const row=proofs.find(r=>r.identity.primaryDi===identity.primaryDi&&
    r.identity.publicDeviceRecordKey===identity.publicDeviceRecordKey);
  assert(row?.publishedClaimId);
  assert.equal(row.access.keyUrl,null);
  assert.equal(row.access.bytes,null);
  assert.equal(row.observedOn,receipt.capturedOnUtc);
  assert.equal(row.access.sha256,captures.di.sha256);
  assert.deepEqual(captures.record_key.sha256,captures.di.sha256);
  assert.deepEqual(row.publicRecordKeyProof,{url:captures.record_key.url,
    locator:'gudid.device.publicDeviceRecordKey',bytes:captures.record_key.bytes});
 }
 assert.equal(rows.filter(row=>row.access.keyUrl).length,6);
 assert.equal(udiRegister(release,{...route,jurisdiction:'FR'}).rows.length,0);
 assert.equal(udiRegister(release,{...route,record:proofs[0].publishedClaimId}).rows.length,0);
});

test('similar model, same title and changed original capture cannot borrow a public-key witness',()=>{
 const first='03607450590265',second='03607450590135',alias='03607450590272';
 const exact=(source,di)=>udiRegister(source,{...route,q:di}).rows[0];
 const [a,b,c]=[first,second,alias].map(di=>exact(release,di));
 assert.equal(a.identity.brand,b.identity.brand);
 assert.notEqual(a.publicRecordKeyProof.url,b.publicRecordKeyProof.url);
 assert.equal(c.publicRecordKeyProof,undefined);
 const fakeTitle={...release,claims:release.claims.map(row=>row.id===c.publishedClaimId
  ?{...row,udiScope:{...row.udiScope,brand:a.identity.brand,model:a.identity.versionModelNumber}}:row)};
 assert.equal(exact(fakeTitle,alias).publicRecordKeyProof,undefined);
 const sourceId=release.claims.find(row=>row.id===a.publishedClaimId).sourceId;
 for(const change of [{sha256:'0'.repeat(64)},{retrievedAt:'2026-12-03'}]){
  const wrongCapture={...release,sources:release.sources.map(source=>source.id===sourceId?{...source,...change}:source)};
  assert.equal(udiRegister(wrongCapture,route).available,17);
  assert.equal(exact(wrongCapture,first).publicRecordKeyProof,undefined);
 }
});
