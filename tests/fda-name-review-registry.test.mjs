import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import data from '../lanes/g-fda-name-review-registry-20261210/receipt.json' with {type:'json'};
const bytes=readFileSync(new URL('../docs/audits/data-consolidation-baseline-2026-12-03.json',import.meta.url));
const baseline=JSON.parse(bytes).history;
test('the eight exact FDA response receipts complete the omitted cohort without admitting historical identities',()=>{
 assert.equal(data.baselineSha256,createHash('sha256').update(bytes).digest('hex'));
 assert.equal(data.checkedOn,'2026-12-10');
 assert.deepEqual(data.candidateRows.map(r=>r.fei),baseline.uncoveredByOlderRegistryCheck);
 assert.equal(new Set(data.candidateRows.map(r=>r.fei)).size,8);
 const control=data.positiveControl;
 assert.equal(control.fei,'2245451');assert.equal(control.httpStatus,200);assert.equal(control.resultRows,117);
 assert.equal(control.reportedDatasetUpdate,'2026-11-30');
 for(const r of data.candidateRows){
  const archive=baseline.candidateFeis.find(x=>x.fei===r.fei);
  assert.deepEqual(r.reportedNames,archive.reportedNames);
  assert.deepEqual(r.reportedManufacturerCountryCodes,archive.reportedManufacturerCountryCodes);
  assert.equal(r.observedArchiveMonths,archive.observedArchiveMonths);
  assert.equal(r.lookupStatus,'no-exact-match');assert.equal(r.historicalIdentity,'unresolved');
  assert.equal(r.httpStatus,404);assert.equal(r.sourceBytes,80);
  const url=new URL(r.url);
  assert.equal(url.origin,'https://api.fda.gov');
  assert.equal(url.pathname,'/device/registrationlisting.json');
  assert.equal(url.searchParams.get('search'),'registration.fei_number:"'+r.fei+'"');
  assert.equal(url.searchParams.get('limit'),'1');
 }
});
