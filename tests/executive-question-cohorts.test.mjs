import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {selectClaims,validateRelease,parseRoute} from '../src/model.ts';
import {selectFacilityEvidence} from '../src/fda-facility-evidence.ts';
import {executiveQuestionCohorts} from '../src/executive-question-cohorts.ts';

const release=validateRelease(JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url),'utf8')));
const answers=(hash)=>{
  const route=parseRoute(hash);
  return executiveQuestionCohorts(selectClaims(release,route),route);
};

test('executive answers count each supported record at only its documented grain',()=>{
  const actual=answers('#/overview');
  assert.equal(actual.organization.metric,'7 filed FDA establishment IDs');
  assert.match(actual.organization.summary,/does not establish a currently operating site/);
  const refs=new Set(release.claims.filter(c=>c.catalogueScope).map(c=>c.relatedKey));
  assert.equal(actual.products.metric,refs.size+' documented catalogue REF strings');
  assert.match(actual.products.summary,/not a unique product/);
  assert.equal(actual.trade.metric,'2 FDA refusal lines');
  assert.match(actual.trade.summary,/Shipment volumes, routes and refusal rates are not measured/);
  assert.equal(actual.partners.metric,'Not assessed');
  assert.equal(actual.regulation.metric,'Not assessed');
  assert.equal(actual.evidence.metric,'50 contributing public sources');
});

test('the same query and jurisdiction filter affects each document type separately',()=>{
  const viaVietnam=answers('#/overview?q=00801&country=VN');
  assert.equal(viaVietnam.organization.metric,'2 organization findings');
  assert.equal(viaVietnam.products.metric,'1 product evidence record');
  assert.equal(viaVietnam.trade.metric,'No matches in this evidence view');
  assert.match(viaVietnam.trade.summary,/does not show an absence/);
  assert.equal(viaVietnam.evidence.metric,'2 contributing public sources');
  const franceFiledViaUs=answers('#/overview?q=3001573851&country=US');
  assert.equal(franceFiledViaUs.organization.metric,'1 filed FDA establishment ID');
  assert.equal(answers('#/overview?q=3001573851&country=FR').organization.metric,'No matches in this evidence view');
  assert.equal(selectFacilityEvidence(parseRoute('#/organization?country=US')).filter(row=>row.kind==='unresolved').length,2);
  assert.equal(answers('#/overview?q=does-not-match').evidence.metric,'No matches in this evidence view');
  assert.equal(answers('#/overview?q=does-not-match').partners.metric,'Not assessed');
});

test('answers are independent of which source appears first',()=>{
  const route=parseRoute('#/overview');
  const forward=selectClaims(release,route);
  assert.deepEqual(executiveQuestionCohorts(forward,route),executiveQuestionCohorts([...forward].reverse(),route));
});
