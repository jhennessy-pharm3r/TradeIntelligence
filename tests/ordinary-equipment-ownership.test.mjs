import test from 'node:test';
import assert from 'node:assert/strict';
import receipt from '../docs/audits/ordinary-equipment-identity-owners.json' with {type:'json'};
import release from '../public/data/release.json' with {type:'json'};
import {udiRegister} from '../src/udi-equipment-register.ts';
import {parseRoute} from '../src/model.ts';
import {ordinaryEquipmentOwners,readEquipmentInputs,validateOwnership} from '../scripts/validate-ordinary-equipment-ownership.mjs';

const us={page:'products',jurisdiction:'US',q:'',record:''};
const p=(cohort)=>'lanes/d-i-accessgudid-'+cohort+'/receipt.json';
const roster=()=>structuredClone(udiRegister(release,us).rows);

test('existing Products register owns ten ordinary equipment labels without recounting four canonical mirrors',()=>{
 const metrics=validateOwnership(receipt);
 assert.deepEqual(metrics,{labelRegisterExactPairs:18,ordinaryEquipmentExactLabelPairs:10,
  existingCanonicalOwners:4,existingSupportingOwners:6,otherRegisterLabelsOutsideThisAudit:8,
  dualSelectorReceiptPairs:10,newPublisherCaptures:0,newCanonicalFacts:0});
 assert.equal(receipt.owners.filter(r=>r.owner==='canonical-finding'&&r.canonicalHref).length,4);
 assert.equal(receipt.owners.filter(r=>r.owner==='supporting-label-record'&&r.canonicalHref===null).length,6);
 assert.equal(receipt.inputs.length,11);
 for(const {primaryDi,publicRecordKey,registerHref} of receipt.owners){
  const [row]=udiRegister(release,parseRoute(registerHref)).rows;
  assert.equal(row.identity.primaryDi,primaryDi);
  assert.equal(row.identity.publicDeviceRecordKey,publicRecordKey);
 }
});

test('same brand stays distinct and the filed desktop software companion is not equipment',()=>{
 const ordinary=ordinaryEquipmentOwners(readEquipmentInputs()).owners;
 const byDi=new Map(roster().map(r=>[r.identity.primaryDi,r.identity]));
 const sta=ordinary.filter(r=>byDi.get(r.primaryDi).brand==='STA R Max®');
 assert.deepEqual(sta.map(r=>byDi.get(r.primaryDi).versionModelNumber),['59026','59013']);
 assert.equal(new Set(sta.map(r=>r.publicRecordKey)).size,2);
 assert(ordinary.some(r=>r.primaryDi==='00850003761039'&&r.discoveryOrdinal===99));
 assert(!ordinary.some(r=>r.primaryDi==='00850003761107'));
 assert(byDi.has('00850003761107'),'the distinct software label remains in the existing combined register');
});

test('independently reject duplicate owners by DI or public key to prevent split-pair drift',()=>{
 for(const field of ['primaryDi','publicDeviceRecordKey']){
  const projectedRoster=roster();
  projectedRoster[0].identity[field]=projectedRoster[1].identity[field];
  assert.throws(()=>ordinaryEquipmentOwners(readEquipmentInputs(),{projectedRoster}),/already has an owner/);
 }
});

test('report the original difference instead of joining on the brand or filling an explicit null',()=>{
 const docs=readEquipmentInputs();
 docs.get(p('equipment')).records[0].identity.catalogNumber='58990';
 assert.throws(()=>ordinaryEquipmentOwners(docs),/Explicit null catalogue field/);
 const projections=roster();
 const analyzer=projections.find(r=>r.identity.primaryDi==='00850003761039');
 analyzer.identity.versionModelNumber='not-the-reviewed-model';
 assert.throws(()=>ordinaryEquipmentOwners(readEquipmentInputs(),{projectedRoster:projections}),/As-filed identity metadata differs/);
});

test('exact selector mismatch, software role change and receipt drift fail closed',()=>{
 const docs=readEquipmentInputs();
 docs.get(p('tcoag-equipment')).records[0].captures.record_key.sha256='0'.repeat(64);
 assert.throws(()=>ordinaryEquipmentOwners(docs),/receipts disagree/);
 const swapped=readEquipmentInputs();
 swapped.get(p('hemosonics-equipment')).records[0].identity.scopeLabel='desktop viewer';
 assert.throws(()=>ordinaryEquipmentOwners(swapped),/viewer is not the analyzer/);
 const saved=structuredClone(receipt);
 saved.inputs[0].sha256='0'.repeat(64);
 assert.throws(()=>validateOwnership(saved),/pin mismatch/);
});

test('supporting and canonical publication roles remain separately owned',()=>{
 const projectedRoster=roster();
 const published=projectedRoster.find(r=>r.identity.primaryDi==='03607450589900');
 const supporting=projectedRoster.find(r=>r.identity.primaryDi==='05391521421081');
 supporting.publishedClaimId=published.publishedClaimId;
 delete published.publishedClaimId;
 assert.throws(()=>ordinaryEquipmentOwners(readEquipmentInputs(),{projectedRoster}),/canonical mirror/);
});

test('the separately reviewed ordinal 35 has one supporting owner, while ordinal 25 remains held',()=>{
 const reviewed=receipt.owners.find(r=>r.discoveryOrdinal===35);
 assert(reviewed);
 assert.equal(reviewed.owner,'supporting-label-record');
 assert.equal(reviewed.canonicalHref,null);
 const [row]=udiRegister(release,parseRoute(reviewed.registerHref)).rows;
 assert.equal(row.identity.versionModelNumber,'58978');
 assert.equal(row.identity.catalogNumber,null);
 assert(row.instrumentWitness);
 assert.equal(udiRegister(release,{...us,q:'03607450582307'}).rows.length,0);
 assert.equal(udiRegister(release,{...us,q:'9f0d0195-cd64-41d6-b391-425a3da26565'}).rows.length,0);
 assert(!receipt.owners.some(r=>r.discoveryOrdinal===25));
});

test('fail closed if the supplement is omitted, replaced by the held pair, or loses its exact evidence',()=>{
 const without=roster().filter(r=>r.identity.primaryDi!=='03607450589788');
 assert.throws(()=>ordinaryEquipmentOwners(readEquipmentInputs(),{projectedRoster:without}),/preserve exactly/);
 for(const substitution of [
  {primaryDi:'03607450582307'},
  {publicDeviceRecordKey:'9f0d0195-cd64-41d6-b391-425a3da26565'},
 ]){
  const rows=roster();
  Object.assign(rows.find(r=>r.identity.primaryDi==='03607450589788').identity,substitution);
  assert.throws(()=>ordinaryEquipmentOwners(readEquipmentInputs(),{projectedRoster:rows}),/held identity/);
 }
 const docs=readEquipmentInputs();
 const filed=docs.get(p('ordinal35'));
 filed.lookups[3].sha256='0'.repeat(64);
 assert.throws(()=>ordinaryEquipmentOwners(docs),/witness differs/);
 const altered=roster();
 delete altered.find(r=>r.identity.primaryDi==='03607450589788').instrumentWitness;
 assert.throws(()=>ordinaryEquipmentOwners(readEquipmentInputs(),{projectedRoster:altered}),/witness binding differs/);
});
