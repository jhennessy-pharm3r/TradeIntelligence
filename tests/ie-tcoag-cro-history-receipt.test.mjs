import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const receipt=load('../lanes/b-i-ie-tcoag-cro-history/receipt.json');
const release=load('../public/data/release.json');
const p=receipt.projection;

test('Gazette, open snapshot, and distinct source and corporate dates reconcile, without a released claim',()=>{
  const g=p.gazetteNameRegistration,c=p.openCompanyRecord;
  assert.equal(g.companyNumberAsShown,'482053');
  assert.equal(c.companyNumberAsShown,'482053');
  assert.deepEqual([g.previousNameAsShown,g.newNameAsShown,c.companyNameAsShown],
    ['DSB HEMOSTASIS LIMITED','TCOAG IRELAND LIMITED','TCOAG IRELAND LIMITED']);
  assert.deepEqual([g.nameChangeRegisteredOn,g.reportWindowStart,g.reportWindowEnd,g.gazetteIssueDate,c.companyRegistrationDateField,c.nameEffectiveDateField],
    ['2010-04-23','2010-04-23','2010-04-29','2010-04-30','2010-03-15','2010-04-23']);
  assert.deepEqual([g.physicalPage,g.printedPage,g.table,g.tableSide,g.rowOnSide],[3,3,'registration of change of name','right',1]);
  assert.deepEqual([c.logicalRecordIncludingHeader,c.recordsScanned,c.exactNumberRows],[678546,829421,1]);
  assert.equal(c.otherNumberNameOnlyControls.every(r=>r.rows===0),true);
  assert.ok(release.claims.some(r=>r.id==='org-tcoag-ie'));
  assert.ok(release.claims.some(r=>r.id==='org-trinity-coagulation-assets'));
  assert.ok(!release.claims.some(c=>c.originalId==='482053'));
});

test('only Company Records is explicitly CC BY 4.0; no raw sources enter the release',()=>{
  assert.match(receipt.rights.gazetteScope,/no document redistribution or CC licence assertion/);
  assert.equal(p.companyDatasetResource.licenceIdAsShown,'CC-BY-4.0');
  assert.equal(receipt.companiesMember.zipMemberLocalTimestamp,'2026-11-17T04:12:34');
  assert.equal(receipt.companiesMember.timeZone,null);
  assert.equal(receipt.retrievedOn,'2026-12-02');
  assert.equal(receipt.companiesMember.bytes,194603455);
  assert.match(receipt.companiesMember.sha256,/^[a-f0-9]{64}$/);
  assert.deepEqual(Object.keys(p.openCompanyRecord),[
    'companyNumberAsShown','companyNameAsShown','companyRegistrationDateField','nameEffectiveDateField',
    'logicalRecordIncludingHeader','recordsScanned','exactNumberRows','otherNumberNameOnlyControls',
  ]);
  for(const s of Object.values(receipt.sources)){
    assert.match(s.sha256,/^[a-f0-9]{64}$/);
    assert.ok(!release.sources.some(r=>r.url===s.url));
  }
});
