import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const receipt=load('../lanes/d-h-i-uthealth-stago-po/receipt.json');
const release=load('../public/data/release.json');
const {procurement:r,periodContextOnly:f}=receipt.projection;
const buyer='The University of Texas Health Science Center at San Antonio';

test('one dated equipment PO line; freight and discount lines are not counted as equipment',()=>{
  assert.deepEqual(Object.keys(receipt),['schemaVersion','retrievedOnUtc','sources','projection']);
  assert.deepEqual(Object.keys(receipt.projection),['procurement','periodContextOnly']);
  assert.deepEqual(r,{
    buyerAsPrinted:buyer,buyerRole:'purchasing institution',
    supplierRole:'named vendor on the approved order line',
    evidenceJurisdiction:'US',reportMonth:'2024-01',recordGrain:'approved purchase order line',
    sourceLocator:{source:'january-po.pdf',physicalPage:79},
    poNumberAsPrinted:'0001360170',lineNumber:1,approvedOn:'2024-01-11',
    supplierAsPrinted:'DIAGNOSTICA STAGO INC',equipmentDescriptorAsPrinted:'STA-R Max3 with Cap Piercing',
    orderedQuantity:2,unitAsPrinted:'EA',samePoRowsChecked:3,excludedNonEquipmentLines:[
      {lineNumber:2,exclusion:'freight'},{lineNumber:3,exclusion:'discount'},
    ]
  });
});

test('FY2024 and FY2025 context is separate and not retroactive buyer attribution',()=>{
  assert.deepEqual(f,{
    fy2024:{reportedInstitution:buyer,reportYearEnded:'2024-08-31',
      sourceLocator:{source:'fiscal-2024.pdf',physicalPage:198}},
    fy2025:{reportYearEnded:'2025-08-31',reportPeriodLocator:{source:'fiscal-2025.pdf',physicalPage:197},
      reportedSubsequentEventDate:'2025-09-01',reportedIntegrationParticipants:['The University of Texas at San Antonio',buyer],
      eventLocator:{source:'fiscal-2025.pdf',physicalPage:146,section:'Subsequent Events'}},
  });
  assert.ok(r.approvedOn<f.fy2024.reportYearEnded&&f.fy2024.reportYearEnded<f.fy2025.reportYearEnded);
  assert.ok(f.fy2025.reportYearEnded<f.fy2025.reportedSubsequentEventDate);
  assert.notEqual(r.buyerAsPrinted,f.fy2025.reportedIntegrationParticipants[0]);
});

test('public originals are exact link-only pointers and are not a canonical finding, source or partner',()=>{
  const hosts=['wp.uthscsa.edu','www.utsystem.edu'];
  assert.deepEqual(Object.keys(receipt.sources),['january-po.pdf','index.html','fiscal-2024.pdf','fiscal-2025.pdf']);
  assert.deepEqual(Object.values(receipt.sources).map(s=>s.bytes),[884867,54459,3365792,3331930]);
  for(const s of Object.values(receipt.sources)){
    assert.deepEqual(Object.keys(s),['url','bytes','sha256']);
    assert.ok(hosts.includes(new URL(s.url).hostname));
    assert.match(s.sha256,/^[0-9a-f]{64}$/);
    assert.ok(!release.sources.some(row=>row.url===s.url||row.sha256===s.sha256));
  }
  assert.ok(!release.claims.some(c=>c.originalId===r.poNumberAsPrinted||c.roleProfile?.counterparty===buyer));
});
