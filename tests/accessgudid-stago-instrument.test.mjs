import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import release from '../public/data/release.json' with {type:'json'};
import selected from '../src/accessgudid-stago-instrument.runtime.json' with {type:'json'};
import receipt from '../lanes/d-i-accessgudid-ordinal35/receipt.json' with {type:'json'};
import ledger from '../docs/parity/stago-product-identity-reconciliation.json' with {type:'json'};
import {productAnalytics} from '../src/product-analytics.ts';
import {udiRegister,udiRegisterScope} from '../src/udi-equipment-register.ts';
import {buildRuntimeInventory} from '../scripts/runtime-input-inventory.mjs';

const us={page:'products',q:'',jurisdiction:'US',record:''};
const {primaryDi:di,publicDeviceRecordKey:key}=receipt.identity;
const auditPath='lanes/d-i-accessgudid-ordinal35/receipt.json';
const runtimePath='src/accessgudid-stago-instrument.runtime.json';
const exact=q=>udiRegister(release,{...us,q}).rows;
test('one minimal supporting label is projected literally from pinned independent original selectors',()=>{
 const bytes=readFileSync(new URL('../'+auditPath,import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'0b506fc2be675a932026588d9a511e5725d3ed1b0d3fdb75d32fb76ee263989b');
 assert.deepEqual(Object.keys(selected).sort(),['access','identity','instrumentWitness','observedOn','publisher','termsUrl'].sort());
 assert.deepEqual(Object.keys(selected.instrumentWitness).sort(),['locator','observedOn','sha256','url']);
 assert.deepEqual(selected.identity,receipt.identity);
 assert.equal(selected.identity.catalogNumber,null);
 const [p,k,w,wRepeat]=receipt.lookups;
 assert.equal(p.sha256,k.sha256);
 assert.equal(p.bytes,k.bytes);
 assert.deepEqual(selected.access,{diUrl:p.url,keyUrl:k.url,locator:'gudid.device; one identifiers.identifier with deviceIdType=Primary',bytes:p.bytes,sha256:p.sha256});
 assert.equal(w.sha256,wRepeat.sha256);
 assert.deepEqual(selected.instrumentWitness,{url:w.url,locator:'Device Information: UDI-Device Identifier and Device Model Number',observedOn:w.accessRequestedAtUtc.slice(0,10),sha256:w.sha256});
 assert.equal(selected.observedOn,p.accessRequestedAtUtc.slice(0,10));
 assert.equal(receipt.fdaHostedManufacturerReportedDeviceFields['UDI-Device Identifier'],di);
 assert.equal(receipt.fdaHostedManufacturerReportedDeviceFields['Reporter Type'],'Manufacturer');
 assert.equal(receipt.fdaHostedManufacturerReportedDeviceFields['Device Model Number'],'IVD COAGULATION DEVICE/INSTRUMENT');
 assert.equal(selected.termsUrl,receipt.reuse.accessGudidTerms);
});

test('the only promoted exact row in both readers moves the matching frozen ordinal; no canonical fact or same-brand join',()=>{
 assert.deepEqual(exact(di),[selected]);
 assert.deepEqual(exact(key),[selected]);
 assert.equal(exact(di.slice(0,-1)).length,0);
 assert.equal(exact(key.slice(0,-1)).length,0);
 assert.equal(exact('03607450590265')[0].instrumentWitness,undefined);
 assert.equal(udiRegister(release,{...us,jurisdiction:'FR',q:di}).rows.length,0);
 assert.equal(udiRegister(release,{...us,q:di,record:'gudid-'+di}).rows.length,0);
 assert.equal(udiRegister(release,{...us,q:di},'TCOAG IRELAND LIMITED').rows.length,0);
 assert.equal(release.claims.some(c=>c.originalId===di||c.udiScope?.publicRecordKey===key),false);
 const cohort=productAnalytics(release,{...us,q:di}).cohorts.find(c=>c.id==='supporting-di');
 assert.equal(cohort.rows.length,1);
 assert.equal(cohort.rows[0].canonicalClaimId,undefined);
 assert.equal(cohort.rows[0].catalogueNumberAsFiled,null);
 assert.equal(cohort.rows[0].manufacturerReportedInstrumentWitness,true);
 assert.equal(cohort.rows[0].detailHref,'#/products?q='+di+'&country=US');
 const l=ledger.records.filter(x=>x.deviceIdentifier===di||x.publicRecordKey===key);
 assert.equal(l.length,1);
 assert.equal(l[0].sourceOrdinal,receipt.discovery.rowOrdinal);
 assert.equal(l[0].targetRecord.path,runtimePath);
 assert.equal(l[0].targetRecord.route,cohort.rows[0].detailHref);
 assert.equal(l[0].targetRecord.cohort,'supporting');
 assert.deepEqual([udiRegisterScope.admitted,udiRegisterScope.scopeUnresolved,udiRegisterScope.discoveryPairs],[18,1,162]);
});

test('the source audit receipt is not a browser dependency',()=>{
 const inventory=buildRuntimeInventory();
 assert.deepEqual(inventory.inputs.find(i=>i.path===runtimePath)?.directConsumers,['src/accessgudid-destiny.ts']);
 assert.equal(inventory.inputs.find(i=>i.path===auditPath)?.directConsumers?.length??0,0);
});
