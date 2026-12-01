import assert from 'node:assert/strict';
import test from 'node:test';
import {selectFacilityEvidence} from '../src/fda-facility-evidence.ts';
import {filedCountryChoices,facilityRecordsByFiledCountry} from '../src/facility-country-coverage.ts';

const route={page:'organization',q:'',jurisdiction:'US',record:''};
test('exact filed country partitions the seven positive rows; two unresolved are unassigned only',()=>{
  const rows=selectFacilityEvidence(route);
  const counts=Object.fromEntries(filedCountryChoices(rows).map(c=>[c.key,c.count]));
  assert.deepEqual(counts,{all:9,'country:FR':2,'country:DE':1,'country:IE':1,'country:US':3,unassigned:2});
  assert.deepEqual(facilityRecordsByFiledCountry(rows,'country:FR').map(r=>r.fei),['3001573851','3003565434']);
  assert.deepEqual(facilityRecordsByFiledCountry(rows,'unassigned').map(r=>r.fei),['3002806856','3009022753']);
  assert.deepEqual(facilityRecordsByFiledCountry(rows,'country:IE').map(r=>r.fei),['3008386529']);
  assert.equal(facilityRecordsByFiledCountry(rows,'all').length,9);
});

test('local counts do not broaden filtered evidence or assign a country on name or partial identifiers',()=>{
  const rows=selectFacilityEvidence({...route,q:'3009022753'});
  assert.deepEqual(filedCountryChoices(rows).map(c=>[c.key,c.count]),[['all',1],['unassigned',1]]);
  assert.deepEqual(facilityRecordsByFiledCountry(rows,'country:IE'),[]);
  assert.deepEqual(selectFacilityEvidence({...route,jurisdiction:'IE'}),[]);
  assert.deepEqual(facilityRecordsByFiledCountry(selectFacilityEvidence({...route,q:'DSRV'}),'country:FR'),[]);
});
