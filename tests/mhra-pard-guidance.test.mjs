import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {getMhraGuidance,mhraGuidanceMode} from '../src/mhra-pard-guidance.ts';
import {getFdaRegistrationReference} from '../src/fda-registration-reference.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';

const inRepo=name=>readFileSync(new URL(name,import.meta.url));
const uk=parseRoute('#/regulation?country=GB');

test('UK reader projects only the exact reviewed MHRA facts, guidance dates and public audit data',()=>{
  const bytes=inRepo('../lanes/j-i-uk-mhra-pard/receipt.json');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'bf02f5b0947aa6b274a8c0fd65278fec8a85f7b4334b135af428a92c713f260e');
  const d=JSON.parse(bytes);
  const {publisher,title,firstPublishedDate,guidanceLastUpdatedDate,verifiedOn,observations,provenance:p}=d;
  const {url:apiUrl,sha256,locator}=p.originalContentApi;
  const {url:publicUrl}=p.visibleGuidance;
  const {licence,attribution}=p.reuse;
  const runtime=JSON.parse(inRepo('../lanes/j-i-uk-mhra-pard-reader/runtime.json'));
  assert.deepEqual(runtime,{publisher,title,firstPublishedDate,guidanceLastUpdatedDate,verifiedOn,observations,
    source:{publicUrl,apiUrl,sha256,locator},reuse:{licence,attribution}});
  assert.deepEqual(getMhraGuidance(uk),runtime);
  assert.equal(runtime.guidanceLastUpdatedDate,'2026-11-11');
  assert.doesNotMatch(JSON.stringify(runtime),/normalizedStatementSha256|registerSectionUrl|individualRegistersQueried|companyOrProductClaims|updated_at|<html|permission to market/i);
});

test('same-tab UK scope does not change US, selected findings, countries, or canonical downloads',()=>{
  assert.equal(mhraGuidanceMode({...uk,jurisdiction:'',q:'mhra'}),'entry');
  assert.equal(getMhraGuidance({...uk,jurisdiction:'',q:'mhra'}),undefined);
  for(const q of ['', '  MHRA ', 'PARD', '2026-11-11', 'certification', 'registration information']){
    assert.ok(getMhraGuidance({...uk,q}),q);
  }
  for(const x of [{q:'807.39'},{q:'DEN180017'},{q:'2245451'},{jurisdiction:'US'},{jurisdiction:'CA'},
    {jurisdiction:'FR'},{page:'evidence'},{page:'organization'},{page:'products'},{page:'trade'},{record:'some-finding'}]){
    assert.equal(mhraGuidanceMode({...uk,...x}),'none',JSON.stringify(x));
    assert.equal(getMhraGuidance({...uk,...x}),undefined);
  }
  assert.ok(getFdaRegistrationReference({...uk,jurisdiction:'US',q:'registration'}));
  assert.ok(getFdaRegistrationReference({...uk,jurisdiction:'',q:'registration'}));
  assert.equal(getFdaRegistrationReference({...uk,q:'registration'}),undefined);
  const release=validateRelease(JSON.parse(inRepo('../public/data/release.json')));
  const evidence={...uk,page:'evidence',q:'PARD'};
  assert.deepEqual(selectClaims(release,evidence),[]);
  assert.deepEqual(evidenceExportRows(release,evidence),[]);
  const sources=getMhraGuidance(uk).source;
  assert.ok(!release.sources.some(s=>s.url===sources.publicUrl||s.url===sources.apiUrl));
});
