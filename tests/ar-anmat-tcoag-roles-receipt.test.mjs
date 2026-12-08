import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const m=JSON.parse(readFileSync(new URL('../lanes/d-j-ar-anmat-tcoag-roles/receipt.json',import.meta.url),'utf8'));
test('ANMAT dated laboratory and establishment roles do not verify a device registration or a shipment',()=>{
  assert.deepEqual(m.decisions.map(x=>x.id),['6765/2010','1170/2017']);
  assert.match(m.decisions[0].source,/Dispo_6765-10\.pdf$/);
  assert.notEqual(m.decisions[0].alternateArchivedCopy.sha256,m.decisions[0].sha256);
  assert.equal(m.decisions[0].newLaboratoryAsFiled,'TCOAG IRELAND LIMITED');
  assert.deepEqual(m.decisions[0].annexPages,[3,4,5]);
  assert.equal(m.decisions[1].establishmentIdAsFiled,'118');
  assert.equal(m.decisions[1].certificateStatedExpiry,'2019-01-26');
  assert.ok(m.decisions.every(x=>x.isAnalyzerRegistration===false&&/^[a-f0-9]{64}$/.test(x.sha256)));
  assert.equal(m.boundaries.arAnalyzerRegistrationPM11892Verified,false);
  assert.equal(m.boundaries.currentImporterAuthorizationAsserted,false);
  assert.equal(m.boundaries.analyzerPurchaseOrShipmentVerified,false);
  assert.equal(m.boundaries.runtimeFindingsAdmitted,0);
});
