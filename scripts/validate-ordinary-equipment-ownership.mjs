import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseRoute,routeHref,selectClaims} from '../src/model.ts';
import {udiRegister} from '../src/udi-equipment-register.ts';
import {buildRuntimeInventory} from './runtime-input-inventory.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const registryPath='docs/audits/ordinary-equipment-identity-owners.json';
const scopeInput='lanes/d-udi-equipment-screen/runtime.json';
const releaseInput='public/data/release.json';
const view='#/products';
const component='src/AccessGudidDestiny.tsx';
const selector='src/udi-equipment-register.ts';
const supportingSelector='src/accessgudid-destiny.ts';
const auditBase='40bba2935f250e8cbb5c05f664daab5952295f87';
const admittedInstrument={
  ordinal:35, di:'03607450589788', key:'791154e7-f8f0-4a55-b811-bdbdeb55dc75',
  projection:'src/accessgudid-stago-instrument.runtime.json',
  receipt:'lanes/d-i-accessgudid-ordinal35/receipt.json',
};
const heldInstrument={
  ordinal:25, di:'03607450582307', key:'9f0d0195-cd64-41d6-b391-425a3da26565',
  receipt:'lanes/d-i-accessgudid-ordinal25/receipt.json',
};
const regulator='https://accessgudid.nlm.nih.gov';
const lookup=regulator+'/api/v3/devices/lookup.json?';
const terms=regulator+'/terms';

const cohorts=[
  {name:'stago-equipment',receipt:'lanes/d-i-accessgudid-equipment/receipt.json',
   runtime:releaseInput,proof:'canonical-mirror',ordinals:[28,30,31,34],ordinalField:'upstreamRecordOrdinal'},
  {name:'destiny-max',receipt:'lanes/d-i-accessgudid-destiny/receipt.json',
   runtime:'lanes/d-i-accessgudid-destiny/receipt.json',proof:'supporting-owner',ordinals:[108],ordinalField:null},
  {name:'tcoag-equipment',receipt:'lanes/d-i-accessgudid-tcoag-equipment/receipt.json',
   runtime:'src/accessgudid-tcoag-equipment.runtime.json',proof:'supporting-owner',ordinals:[109,111,112],ordinalField:'legacyOrdinal'},
  {name:'hemosonics-analyzer',receipt:'lanes/d-i-accessgudid-hemosonics-equipment/receipt.json',
   runtime:'src/accessgudid-analyzer-software.runtime.json',proof:'supporting-owner',ordinals:[99],ordinalField:'legacyOrdinal'},
];
const inputRoles=[
  [releaseInput,'shared-canonical-projection'],
  [scopeInput,'approved-register-allowlist'],
  ['src/accessgudid-tcoag-equipment.runtime.json','supporting-register-projection'],
  ['src/accessgudid-analyzer-software.runtime.json','supporting-register-projection'],
  ...cohorts.map(c=>[c.receipt,c.runtime===c.receipt?'supporting-record-and-proof':'audit-proof']),
  [admittedInstrument.projection,'separately-reviewed-supporting-projection'],
  [admittedInstrument.receipt,'audit-proof'],
  [heldInstrument.receipt,'audit-proof'],
];
const identityFields=['primaryDi','issuingAgency','publicDeviceRecordKey','brand','reportedLabeler',
  'versionModelNumber','catalogNumber','devicePublishDate','publicVersionNumber','publicVersionDate'];
const identityKey=(i)=>JSON.stringify([i.primaryDi,i.publicDeviceRecordKey]);
const identityView=(i)=>Object.fromEntries(identityFields.map(k=>[k,i[k]]));
const sha256=/^[0-9a-f]{64}$/;
const diPattern=/^\d{14}$/;
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
const read=(p,d=root)=>readFileSync(join(d,p));
const parse=(p,d=root)=>JSON.parse(read(p,d));
const route={page:'products',jurisdiction:'US',q:'',record:''};
const digest=(b)=>createHash('sha256').update(b).digest('hex');

export function readEquipmentInputs(directory=root){
  // All inputs were already reviewed and tracked. No publisher requests or original bodies.
  return new Map(inputRoles.map(([path])=>[path,parse(path,directory)]));
}

function collectUnique(index,identity,where){
  const k=identityKey(identity);
  assert.match(identity.primaryDi,diPattern,'Invalid primary DI: '+where);
  assert.match(identity.publicDeviceRecordKey,uuid,'Invalid public key: '+where);
  assert(!index.pairs.has(k)&&!index.dis.has(identity.primaryDi)&&!index.publicKeys.has(identity.publicDeviceRecordKey),
    'An exact pair, DI or public key already has an owner: '+where);
  index.pairs.add(k);index.dis.add(identity.primaryDi);index.publicKeys.add(identity.publicDeviceRecordKey);
  return k;
}
const blankIndex=()=>({pairs:new Set(),dis:new Set(),publicKeys:new Set()});

function exactProof(rec){
  const {identity:i,captures}=rec, di=captures.di, key=captures.record_key;
  assert.equal(i.issuingAgency,'GS1');
  assert(i.brand?.length&&i.reportedLabeler?.length&&i.versionModelNumber?.length);
  assert.equal(i.catalogNumber,null,'Explicit null catalogue field cannot be filled by model text');
  assert.match(i.devicePublishDate,datePattern);
  assert.match(i.publicVersionDate,datePattern);
  assert(Number.isInteger(i.publicVersionNumber)&&i.publicVersionNumber>0);
  assert.equal(di.url,lookup+'di='+i.primaryDi,'DI source selector mismatch');
  assert.equal(key.url,lookup+'record_key='+i.publicDeviceRecordKey,'Public key source selector mismatch');
  assert.match(di.sha256,sha256);
  assert.equal(key.sha256,di.sha256,'The exact selector receipts disagree on bytes');
  assert(Number.isSafeInteger(di.bytes)&&di.bytes>0);
  assert.equal(key.bytes,di.bytes,'The exact selector receipts disagree on length');
  return di;
}

function checkSupplement(documents,row){
  const i=row.identity,a=admittedInstrument;
  const receipt=documents.get(a.receipt), projection=documents.get(a.projection);
  assert.equal(receipt.discovery.rowOrdinal,a.ordinal);
  assert.deepEqual([i.primaryDi,i.publicDeviceRecordKey],[a.di,a.key]);
  assert.deepEqual(identityView(i),identityView(receipt.identity),'Separately reviewed identity changed');
  assert.deepEqual(identityView(i),identityView(projection.identity),'Separately reviewed projection changed');
  assert.equal(row.publisher,projection.publisher,'Retain AccessGUDID publisher attribution');
  assert.equal(row.access.locator,projection.access.locator,'Retain the primary device selector locator');
  const [di,key,witness,repeat]=receipt.lookups;
  assert.equal(receipt.lookups.length,4);
  assert(receipt.lookups.every(hit=>hit.httpStatus===200&&Number.isSafeInteger(hit.bytes)&&hit.bytes>0),
    'Pinned selector observations must be exact original successes');
  exactProof({identity:i,captures:{di,record_key:key}});
  assert.deepEqual([row.access.diUrl,row.access.keyUrl,row.access.bytes,row.access.sha256],
    [di.url,key.url,di.bytes,di.sha256],'Separately reviewed selector fingerprints differ');
  assert.equal(row.termsUrl,terms);
  assert.equal(row.observedOn,di.accessRequestedAtUtc.slice(0,10),'Preserve the NLM capture date');
  assert.equal(row.observedOn,key.accessRequestedAtUtc.slice(0,10),'Selector capture dates differ');
  assert.equal(receipt.fdaHostedManufacturerReportedDeviceFields['UDI-Device Identifier'],i.primaryDi,
    'Instrument witness must support the same exact DI');
  assert.match(witness.sha256,sha256);
  assert.deepEqual([witness.url,witness.sha256,witness.bytes],[repeat.url,repeat.sha256,repeat.bytes],
    'Repeated independent instrument witness differs');
  assert.deepEqual(row.instrumentWitness,{url:witness.url,sha256:witness.sha256,
    locator:'Device Information: UDI-Device Identifier and Device Model Number',
    observedOn:witness.accessRequestedAtUtc.slice(0,10)},'Exact instrument witness binding differs');
  assert.equal(row.publishedClaimId,undefined,'Supplement must remain supporting only');
}

export function ordinaryEquipmentOwners(documents,{projectedRoster}={}){
  const release=documents.get(releaseInput), admitted=documents.get(scopeInput);
  // Count the 17 historical pairs plus the one already-reviewed supplement. No other held
  // pair can enter this audit by brand, model, labels or a generic code.
  const rows=projectedRoster??udiRegister(release,route).rows;
  const admittedIndex=blankIndex(), viewIndex=blankIndex(), ownedIndex=blankIndex();
  assert.equal(admitted.scope.admitted,17);
  for(const i of admitted.previousExactPairs)collectUnique(admittedIndex,{primaryDi:i.primaryDi,publicDeviceRecordKey:i.publicRecordKey},'historical admission list');
  collectUnique(admittedIndex,{primaryDi:admittedInstrument.di,publicDeviceRecordKey:admittedInstrument.key},
    'separately reviewed existing admission');
  const byPair=new Map(rows.map(r=>[collectUnique(viewIndex,r.identity,'public equipment and software register'),r]));
  const held=documents.get(heldInstrument.receipt);
  assert.deepEqual([held.discovery.ordinal,held.identity.primaryDi,held.identity.publicDeviceRecordKey],
    [heldInstrument.ordinal,heldInstrument.di,heldInstrument.key],'Held source identity changed');
  assert(!viewIndex.dis.has(heldInstrument.di)&&!viewIndex.publicKeys.has(heldInstrument.key)&&
    !release.claims.some(c=>c.udiScope&&(c.originalId===heldInstrument.di||c.udiScope.publicRecordKey===heldInstrument.key)),
    'Reviewed-but-held identity must not have an owning register row');
  assert.deepEqual(viewIndex.pairs,admittedIndex.pairs,'Owning register must preserve exactly the existing approved pairs');
  assert.equal(rows.filter(r=>r.publishedClaimId).length,11);
  assert.equal(rows.filter(r=>!r.publishedClaimId).length,7);
  const owners=[];
  for(const c of cohorts){
    const receipt=documents.get(c.receipt);
    assert.equal(receipt.jurisdiction,'US');
    assert.match(receipt.capturedOnUtc,datePattern,'Preserve the capture date separately');
    const entries=c.ordinalField?receipt.records:[receipt];
    const selected=c.ordinalField?entries.filter(r=>c.ordinals.includes(r[c.ordinalField])):entries;
    assert.equal(selected.length,c.ordinals.length,'Missing selected equipment proof');
    if(c.ordinalField)assert.deepEqual(selected.map(r=>r[c.ordinalField]),c.ordinals,'Missing/duplicate original receipt ordinal');
    // This reference has different evidence grain from a device's model field.
    if(c.name==='destiny-max')assert.equal(receipt.discovery.ordinal,c.ordinals[0],'Changed Destiny MAX discovery ordinal');
    if(c.name==='hemosonics-analyzer')assert.equal(selected[0].identity.scopeLabel,'analyzer','The desktop viewer is not the analyzer');
    for(const [index,rec] of selected.entries()){
      const i=rec.identity,key=collectUnique(ownedIndex,i,c.name);
      const di=exactProof(rec);
      const row=byPair.get(key);
      assert(row,'No exact owning route row for approved equipment record');
      assert.deepEqual(identityView(row.identity),identityView(i),'As-filed identity metadata differs across views');
      assert.equal(row.observedOn,receipt.capturedOnUtc,'A capture date is not a publication/version date');
      assert.equal(row.termsUrl,terms);
      assert.deepEqual([row.access.diUrl,row.access.sha256],[di.url,di.sha256],'Original DI receipt mismatch');
      const registerHref=routeHref({...route,q:i.primaryDi});
      let canonicalHref=null;
      if(c.proof==='canonical-mirror'){
        const claim=release.claims.find(claim=>claim.id===row.publishedClaimId);
        assert(claim?.udiScope&&claim.originalId===i.primaryDi&&claim.udiScope.publicRecordKey===i.publicDeviceRecordKey,
          'An existing canonical mirror needs its exact approved claim');
        assert.equal(row.access.keyUrl,null,'Canonical record and source receipt proofs should remain separate');
        canonicalHref=routeHref({...route,q:i.primaryDi,record:claim.id});
        assert.equal(selectClaims(release,parseRoute(canonicalHref)).filter(c=>c.id===claim.id).length,1);
      }else{
        assert.equal(row.publishedClaimId,undefined,'Supporting ownership cannot create a canonical claim');
        assert(!release.claims.some(c=>c.udiScope&&(c.originalId===i.primaryDi||c.udiScope.publicRecordKey===i.publicDeviceRecordKey)),
          'A supporting identity overlaps a canonical owner');
        assert.equal(row.access.keyUrl,rec.captures.record_key.url,'Both exact selectors belong to the supporting receipt');
        assert.equal(row.access.bytes,di.bytes);
      }
      owners.push({primaryDi:i.primaryDi,publicRecordKey:i.publicDeviceRecordKey,cohort:c.name,
        owner:c.proof==='canonical-mirror'?'canonical-finding':'supporting-label-record',
        owningInput:c.runtime,sourceReceipt:c.receipt,discoveryOrdinal:c.ordinals[index],
        registerHref,canonicalHref});
    }
  }
  const a=admittedInstrument;
  const supplement=byPair.get(JSON.stringify([a.di,a.key]));
  assert(supplement,'Missing separately reviewed existing admission');
  checkSupplement(documents,supplement);
  assert(!release.claims.some(c=>c.udiScope&&(c.originalId===a.di||c.udiScope.publicRecordKey===a.key)),
    'Supporting supplement must not overlap a canonical owner');
  collectUnique(ownedIndex,supplement.identity,'separately reviewed instrument');
  owners.push({primaryDi:a.di,publicRecordKey:a.key,cohort:'separately-reviewed-stago-instrument',
    owner:'supporting-label-record',owningInput:a.projection,sourceReceipt:a.receipt,
    discoveryOrdinal:a.ordinal,registerHref:routeHref({...route,q:a.di}),canonicalHref:null});
  const canonical=owners.filter(r=>r.owner==='canonical-finding').length;
  assert.deepEqual([owners.length,canonical,ownedIndex.pairs.size],[10,4,10]);
  return {owners,metrics:{labelRegisterExactPairs:rows.length,ordinaryEquipmentExactLabelPairs:owners.length,
    existingCanonicalOwners:canonical,existingSupportingOwners:owners.length-canonical,
    otherRegisterLabelsOutsideThisAudit:rows.length-owners.length,dualSelectorReceiptPairs:owners.length,
    newPublisherCaptures:0,newCanonicalFacts:0}};
}

function verifyBindings(inventory){
  assert(inventory.routeInputs[view]?.reachable.includes(component),'Products owns the selected equipment reader');
  const moduleByPath=new Map(inventory.modules.map(module=>[module.path,module]));
  assert(moduleByPath.get(component)?.imports.some(i=>!i.typeOnly&&i.target===selector));
  assert(moduleByPath.get(selector)?.imports.some(i=>!i.typeOnly&&i.target===supportingSelector));
  const releaseProjection=inventory.publicProjections.find(r=>r.path===releaseInput);
  assert(releaseProjection?.tracked&&releaseProjection.consumers.includes('src/main.tsx'),
    'Canonical projection has changed fetch ownership');
  const expectedConsumers=new Map([
    [scopeInput,[selector]],
    ...cohorts.filter(c=>c.runtime!==releaseInput).map(c=>[c.runtime,[supportingSelector]]),
    [admittedInstrument.projection,[supportingSelector]],
  ]);
  return inputRoles.map(([path,role])=>{
    const input=inventory.inputs.find(d=>d.path===path);
    if(expectedConsumers.has(path)){
      assert.deepEqual(input?.directConsumers,expectedConsumers.get(path),'Unexpected direct consumer of '+path);
      assert(inventory.routeInputs[view].reachable.includes(path),'Products no longer reaches '+path);
    }else if(role==='audit-proof'){
      assert.deepEqual(input?.directConsumers,[],'Audit-only original receipt entered the runtime: '+path);
    }
    return {path,role};
  });
}

export function replayOwnership(directory=root){
  const paths=verifyBindings(buildRuntimeInventory(directory));
  const result=ordinaryEquipmentOwners(readEquipmentInputs(directory));
  return {schemaVersion:2,scopeBaseCommit:auditBase,semanticOwner:'existing-products-accessgudid-register',
    primaryView:view,primaryComponent:component,
    exactGrainKey:['primaryDi','publicRecordKey'],
    inputs:paths.map(p=>({...p,sha256:digest(read(p.path,directory))})),
    ...result,
    limits:['Supporting and canonical representations are not additive.',
      'Ordinary equipment label records are not countable physical devices, distinct commercial products, catalogue variants, authorization, sites or shipments.',
      'Retains already reviewed field-level receipts; no new original HTTP response or publisher status verification.']};
}

export function validateOwnership(saved,directory=root){
  const replay=replayOwnership(directory);
  assert.deepEqual(saved,replay,'Ordinary equipment owner/receipt pin mismatch; inspect changed evidence before updating');
  return replay.metrics;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(process.argv[2]==='--emit')process.stdout.write(JSON.stringify(replayOwnership(),null,2)+'\n');
  else console.log(JSON.stringify(validateOwnership(parse(registryPath))));
}
