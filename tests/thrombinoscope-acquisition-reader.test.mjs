import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {thrombinoscopeAcquisition} from '../src/thrombinoscope-acquisition.ts';

const original=JSON.parse(readFileSync(new URL('../lanes/b-i-thrombinoscope-acquisition/receipt.json',import.meta.url)));
const release=validateRelease(JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url))));
const selected=hash=>thrombinoscopeAcquisition(parseRoute(hash));

test('one supplementary topic uses the exact reviewed parties, datelines and selected original audit facts',()=>{
  const row=selected('#/organization');
  assert.equal(row.reportedAcquirer,'Diagnostica Stago, Inc.');
  assert.equal(row.target,'Thrombinoscope BV');
  assert.equal(row.reviewedOn,original.capturedOnUtc);
  assert.deepEqual(row.observations.map(o=>[o.date,o.source.sha256,o.source.bytes,o.source.locator]),
    ['2011-07-01','2010-09-23','2009'].map((date,i)=>[date,original.sources[i].sha256,original.sources[i].bytes,original.sources[i].locator]));
  assert.deepEqual(Object.keys(row),['reportedAcquirer','target','reviewedOn','observations']);
  assert.ok(row.observations.every(o=>Object.keys(o.source).sort().join(',')==='bytes,locator,sha256'));
});

test('organization-only literal search and existing record filters do not create a new canonical finding or export',()=>{
  const route='#/organization?q=ThRoMbInOsCoPe';
  assert.equal(selected(route),selected('#/organization?q=2011-07-01'));
  assert.equal(selected(route),selected('#/organization?q=2010-09-23'));
  assert.equal(selected(route),selected('#/organization?q=2009'));
  for(const hash of ['#/organization?q=Thrombinoscope+B.V.','#/organization?q=irrelevant','#/organization?country=NL',
    '#/organization?country=US','#/organization?record=org-synapse','#/organization?record=org-thrombinoscope',
    '#/evidence?q=Thrombinoscope','#/partners?q=Thrombinoscope','#/products','#/trade','#/overview'])
    assert.equal(selected(hash),undefined,hash);
  for(const page of ['organization','evidence','partners','trade'])
    assert.deepEqual(selectClaims(release,parseRoute('#/'+page+'?q=Thrombinoscope')),[]);
  assert.deepEqual(evidenceExportRows(release,parseRoute('#/evidence?q=Thrombinoscope')),[]);
  assert.equal(selectClaims(release,parseRoute('#/organization?q=Synapse')).filter(c=>c.id==='org-synapse').length,1);
});
