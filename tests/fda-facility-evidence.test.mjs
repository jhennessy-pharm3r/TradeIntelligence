import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {facilityArchive,selectFacilityEvidence,selectedFacilityEvidence} from '../src/fda-facility-evidence.ts';

test('source reader projects seven exact F address rows and two unknowns without joining FEIs',()=>{
  const records=selectFacilityEvidence(parseRoute('#/organization'));
  const positive=records.filter(r=>r.kind==='facility');
  assert.deepEqual(positive.map(r=>r.fei),['2245451','3001573851','3003565434','3003943960','3004737529','3008386529','3014240198']);
  assert.deepEqual(records.filter(r=>r.kind==='unresolved'),[
    {kind:'unresolved',id:'fda-facility-3002806856',fei:'3002806856'},
    {kind:'unresolved',id:'fda-facility-3009022753',fei:'3009022753'}
  ]);
  assert.deepEqual(Object.keys(positive[0]).sort(),[
    'address','corroborationDate','expiryYear','fei','id','kind','locator','name','registration'
  ]);
  assert.ok(positive.every(r=>r.expiryYear==='2027'&&r.corroborationDate==='2026-11-23'));
  assert.equal(positive.find(r=>r.fei==='3001573851').registration,'8043723');
  assert.equal(positive.find(r=>r.fei==='3003565434').name,'Diagnostica Stago - Taverny');
  assert.equal(positive.find(r=>r.fei==='3008386529').address.line1,'IDA BUSINESS PARK');
  assert.equal(facilityArchive.memberDate,'2026-11-30');
  assert.equal(facilityArchive.excludedAgentRows,4);
});

test('reader honors Organization, evidence jurisdiction and filter, excluding existing historic refusal routes',()=>{
  const select=hash=>selectedFacilityEvidence(parseRoute(hash));
  assert.match(select('#/organization?country=US&q=8043723&record=fda-facility-3001573851').locator,
    /^Registration\.txt, record 29207/);
  assert.equal(select('#/organization?country=FR&record=fda-facility-3001573851'),undefined);
  assert.equal(select('#/organization?q=Ireland&record=fda-facility-3001573851'),undefined);
  assert.equal(select('#/trade?record=fda-facility-3009022753'),undefined);
  assert.equal(select('#/organization?record=fda-refusal-line-ca5a98fe036e92e7ea23'),undefined);
  assert.equal(select('#/organization?record=fda-facility-3009022753').kind,'unresolved');
});
