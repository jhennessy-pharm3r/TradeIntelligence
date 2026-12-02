import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {mdallClaims,mdallSources,mdallGrain,mdallReceiptPins} from '../src/mdall-policy.ts';
import {productAnalytics} from '../src/product-analytics.ts';
import {productRegisterCoverage} from '../src/product-register-coverage.ts';
import {getDashboardScope} from '../src/enterprise-dashboard.ts';

const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const value=JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url)));
const release=validateRelease(value);
const subset=release.claims.filter(row=>row.grain===mdallGrain);

test('canonical admission preserves exact tuple/multiple parent boundaries and existing canonical prefixes',()=>{
  assert.deepEqual(release.claims.slice(110),mdallClaims);
  assert.deepEqual(release.sources.slice(40),mdallSources);
  assert.equal(digest(release.claims.slice(0,110)), '2fa6f6d5096b51709d43c4bbb07703b10fec697054c95c6f11a09148dff4dd15');
  assert.equal(digest(release.sources.slice(0,40)), '9a4bdd0af366acbc88452ca0df393b0783e6499d61cc03d047bfd7e6c8c331d3');
  assert.equal(subset.length,12);
  assert.equal(new Set(subset.map(c=>c.originalId)).size,12);
  assert.equal(new Set(subset.map(c=>c.mdallScope.licenceNumber)).size,9);
  assert.equal(new Set(subset.map(c=>c.mdallScope.deviceId)).size,11);
  assert.deepEqual(subset.filter(c=>c.mdallScope.deviceId===812253).map(c=>[c.originalId,c.mdallScope.deviceRemoved]),
    [['69138/812253','2017-03-29'],['97027/812253',null]]);
  assert.ok(subset.every(c=>new URL(c.mdallScope.parentAudit.url).searchParams.get('id')===String(c.mdallScope.licenceNumber)&&
    new URL(c.mdallScope.companyAudit.url).searchParams.get('id')===String(c.mdallScope.filedCompanyId)&&
    c.mdallScope.parentAudit.sha256!==mdallSources.find(s=>s.id===c.sourceId).sha256));
  assert.equal(release.sources.filter(s=>s.accessMethod==='original-bytes').length,37);
  assert.equal(release.inputs.filter(s=>mdallReceiptPins.some(p=>p.path===s.path)).length,2);
  assert.ok(subset.every(c=>c.relatedKey===''&&!c.udiScope&&!c.roleProfile&&!c.marketEvidence&&!c.catalogueScope&&c.facilityClaimId===''));
});

test('missing and changed dates, parent, source and unrelated links fail closed',()=>{
  for(const mutate of [
    r=>r.claims.pop(),
    r=>{r.claims.at(-1).mdallScope.parentEnd='2020-01-01';},
    r=>{r.claims.at(-1).mdallScope.filedCompanyId=131868;},
    r=>{r.claims.at(-1).mdallScope.deviceAdded='2010-01-01';},
    r=>{r.claims.at(-1).originalId='83441/812253';},
    r=>{r.claims.at(-1).mdallScope.hazard='not admitted';},
    r=>{r.claims.at(-1).mdallScope.parentAudit.sha256='0'.repeat(64);},
    r=>{r.claims.at(-1).sourceId='fda-k852848';},
    r=>{r.sources.at(-1).sha256='0'.repeat(64);},
  ]){
    const bad=structuredClone(value);mutate(bad);
    assert.throws(()=>validateRelease(bad),/Invalid exact Canadian MDALL/);
  }
});

test('one Canada register, canonical detail/export grain, no duplicate support or altered quantities',()=>{
  const route=parseRoute('#/products?country=CA');
  const all=productAnalytics(release,route);
  assert.equal(all.cohorts.length,1);
  assert.equal(all.cohorts[0].id,'canada');
  assert.equal(all.cohorts[0].cohort,'canonical');
  assert.equal(all.cohorts[0].rows.length,12);
  assert.ok(all.cohorts[0].rows.every(c=>c.canonicalClaimId===c.id&&!c.catalogueNumberAsFiled));
  assert.equal(productRegisterCoverage(route)[0].inView,12);
  const exact=parseRoute('#/products?country=CA&q=69138%2F812253');
  assert.deepEqual(productAnalytics(release,exact).cohorts[0].rows.map(x=>x.sourceIdentifier),['69138/812253']);
  assert.deepEqual(productAnalytics(release,{...route,q:'131868'}).cohorts[0].rows.map(x=>x.sourceIdentifier),['63771/240324','82155/531221']);
  const dashboard=getDashboardScope(release,route,selectClaims(release,route));
  assert.equal(dashboard.metrics.find(m=>m.id==='products-refs').value,0);
  assert.equal(dashboard.metrics.find(m=>m.id==='products-materials').value,null);
  assert.equal(release.claims.filter(c=>c.grain==='FDA refusal line').length,2);
});
