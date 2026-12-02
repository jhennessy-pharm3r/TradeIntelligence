import assert from 'node:assert/strict';
import test from 'node:test';
import receipt from '../lanes/j-f-ca-mdel-date-provenance/receipt.json' with {type:'json'};
import {assessMdelDateWitness as check,instrumentCommencement,mdelDateScope,mdelDateTimeline,
  mdelQuestionDays} from '../src/ca-mdel-date-provenance.ts';
import {caLicenceReferenceMode} from '../src/ca-licence-reference.ts';
import {parseRoute} from '../src/model.ts';

test('the four authority source roles and dates resolve only to the exact source receipt',()=>{
  assert.equal(mdelDateScope.id,'SOR/2026-110');
  assert.equal(instrumentCommencement,'2026-12-01');
  assert.equal(mdelDateScope.capturedOn,receipt.captureCompletedUtc.slice(0,10));
  assert.deepEqual(mdelDateTimeline.map(s=>[s.id,s.day]),[
    ['gazette-final','2026-06-04'],['gazette-issue','2026-06-17'],
    ['hc-earlier','2026-06-17'],['hc-correction','2026-10-30'],
  ]);
  for(const s of mdelDateTimeline){
    assert.equal(s.url,receipt.sources[s.id].url);
    assert.equal(s.publisher,receipt.sources[s.id].publisher);
    assert.equal(new URL(s.url).search,'');
  }
  assert.equal(receipt.chronology.licenceValidityFrom,null);
  assert.equal(receipt.chronology.licenceValidityUntil,null);
  assert.equal(receipt.chronology.regulationEndDate,null);
});

test('published, later correction, and bulletin dates do not substitute for the instrument',()=>{
  const mdel='establishment-record';
  assert.equal(check(mdel,'gazette-final','2026-06-16'),'insufficient');
  for(const day of ['2026-06-17','2026-11-30','2026-12-01','2026-12-02'])assert.equal(check(mdel,'gazette-final',day),'published-boundary');
  assert.equal(check(mdel,'gazette-issue','2026-12-01'),'issue-index-only');
  assert.equal(check(mdel,'hc-correction','2026-10-29'),'insufficient');
  assert.equal(check(mdel,'hc-correction','2026-10-30'),'correction-only');
  assert.equal(check(mdel,'hc-earlier','2026-10-29'),'earlier-bulletin-only');
  for(const day of ['2026-10-30','2026-12-01','2026-12-02'])assert.equal(check(mdel,'hc-earlier',day),'superseded-bulletin');
});

test('unsupported, malformed, unserved or wrong-grain hypotheticals remain insufficient or wrong type',()=>{
  for(const source of mdelDateTimeline){
    for(const day of mdelQuestionDays){
      assert.equal(check('device-record',source.id,day),'wrong-record-grain');
      assert.equal(check('',''+source.id,day),'insufficient');
    }
  }
  for(const day of [undefined,null,'','2026-06-04','2026-10-28','2026-12-03','2026-12-14','2026-02-30','2026-12-01T00:00:00Z']){
    assert.equal(check('establishment-record','gazette-final',day),'insufficient');
  }
  for(const source of [undefined,null,'','hc-guidance','federal-law-reuse','gazette-final?q=patient','example.test',[]]){
    assert.equal(check('establishment-record',source,'2026-12-01'),'insufficient');
  }
});

test('the unchanged reference leaf is scoped to Canada and an existing admitted lookup term',()=>{
  for(const url of ['#/regulation?country=CA','#/regulation?country=CA&q=MDALL'])assert.equal(caLicenceReferenceMode(parseRoute(url)),'reference');
  assert.equal(caLicenceReferenceMode(parseRoute('#/regulation')),'entry');
  for(const url of ['#/regulation?country=US','#/regulation?country=CA&q=unreviewed','#/regulation?country=CA&record=some-actual-record','#/products?country=CA','#/evidence?country=CA']){
    assert.equal(caLicenceReferenceMode(parseRoute(url)),'none');
  }
});
