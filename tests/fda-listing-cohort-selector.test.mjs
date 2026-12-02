import assert from 'node:assert/strict';
import test from 'node:test';
import {facilityArchive,selectFacilityEvidence} from '../src/fda-facility-evidence.ts';
import {selectFdaListingEvidence} from '../src/fda-listing-evidence.ts';

const organization={page:'organization',jurisdiction:'US',q:''};
const facilities=selectFacilityEvidence(organization);
const facility=fei=>facilities.find(record=>record.fei===fei);
const archiveHash=facilityArchive.sha256;
const lookup=fei=>selectFdaListingEvidence(facility(fei),archiveHash);

test('shared equipment reader projects precisely the three anchored records and separate grains',()=>{
  const expected=[
    ['2245451','12815',71,117,12,23,15],
    ['3001573851','79431',29207,11,7,7,4],
    ['3003943960','117876',1413,4,4,4,4]
  ];
  const actual=facilities.flatMap(record=>{
    const evidence=selectFdaListingEvidence(record,archiveHash);
    if(!evidence)return [];
    const {fei,registrationKey,anchorRecord,totalLinks,rows,labelRows,labelStrings}=evidence;
    assert.equal(evidence.archives.length,4);
    assert.equal(evidence.packagedOn,'2026-11-30');
    assert.equal(evidence.retrievedOn,'2026-12-01');
    assert.equal(new Set(rows.map(row=>row.id)).size,rows.length);
    assert(rows.every(row=>row.productCode==='JPA'));
    return [[fei,registrationKey,anchorRecord,totalLinks,rows.length,labelRows,labelStrings]];
  });
  assert.deepEqual(actual.sort(),expected.sort());
  assert.deepEqual(lookup('3001573851').rows.map(row=>row.id),['882053','882055','882056','882057','882058','882059','882060']);
  assert.deepEqual(lookup('3003943960').rows.map(row=>row.id),['254064','254065','254066','254070']);
  assert.equal(lookup('3001573851').mixedOutsideScope,1);
  assert.equal(lookup('3001573851').otherClassNotAssessed,3);
});

test('same group, unresolved facility, wrong key, archive, or filed anchor cannot borrow rows',()=>{
  const resolved=facility('3001573851');
  assert.equal(lookup('3003565434'),undefined);
  assert.equal(lookup('3009022753'),undefined);
  assert.equal(selectFdaListingEvidence(resolved,'0'.repeat(64)),undefined);
  for(const mismatched of [
    {registrationKey:'117876'},{archiveRecord:1413},{locator:'Registration.txt, record 1413 (header included)'},
    {address:{...resolved.address,country:'DE'}},{fei:'3003943960'},
    {name:'DIAGNOSTICA STAGO, INC.'}
  ])assert.equal(selectFdaListingEvidence({...resolved,...mismatched},archiveHash),undefined);
});
