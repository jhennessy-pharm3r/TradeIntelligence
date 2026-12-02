import assert from 'node:assert/strict';
import test from 'node:test';
import {administrativeDateCoverage,administrativeOriginalIssuance,dataset,datedReference,screenAdministrative} from '../lanes/f-administrative/screen.mjs';

const baseline={date:'2026-11-27',jurisdiction:'US',scope:'hypothetical-ordinary-nonhazardous-device'};

test('source, date, locator, check and referral inventory reconciles',()=>{
  const ids = items => [...new Set(items.map(row=>row.id))];
  const sourceIds = ids(dataset.sources);
  assert.equal(sourceIds.length,dataset.sources.length);
  assert.equal(sourceIds.length,12);
  assert.equal(dataset.sources.filter(s=>s.snapshotDate!==null).length,3);
  assert.equal(ids(dataset.topics).length,4);
  assert.equal(dataset.topics.reduce((n,t)=>n+t.checks.length,0),9);
  assert.equal(ids(dataset.referrals).length,7);
  const executable = new Set();
  for(const source of dataset.sources){
    assert.match(source.url,/^https:\/\/(?:www\.)?[a-z.-]+\.gov\//);
    assert.match(source.captureSha256,/^[0-9a-f]{64}$/);
    assert.ok(source.captureBytes>0);
    assert.equal(source.capturedOn,'2026-12-02');
    if(source.snapshotDate!==null)assert.ok(source.url.includes('/on/'+source.snapshotDate+'/'));
  }
  for(const topic of dataset.topics){
    assert.equal(topic.effectiveInterval,null);
    assert.equal(ids(topic.checks).length,topic.checks.length);
    assert.ok(topic.checks.every(check=>Boolean(check.boundary&&check.citations.length)));
    for(const c of topic.checks.flatMap(check=>check.citations)){
      const source=dataset.sources.find(s=>s.id===c.sourceId);
      assert.ok(source&&c.locator&&c.summary);
      if(source.snapshotDate)assert.equal(source.snapshotDate,topic.asOf);
      executable.add(c.sourceId);
    }
  }
  assert.equal(executable.size,5);
  for(const r of dataset.referrals){
    assert.ok(sourceIds.includes(r.sourceId));
    assert.ok(!executable.has(r.sourceId));
    assert.equal(r.effectiveInterval,null);
    assert.equal(r.status,'specialist-only');
    const result=screenAdministrative({...baseline,topicId:r.id,facts:{origin:'reported-present'}});
    assert.equal(result.status,'specialist-only');
    assert.deepEqual(result.checks,[]);
    assert.equal(result.version,null);
  }
});

test('no fact is assumed by the empty form; actual, foreign, stale and malformed scopes fail closed',()=>{
  assert.deepEqual(screenAdministrative(undefined).missing,['topicId','jurisdiction','scope','date']);
  const context={...baseline,topicId:'cbp-invoice'};
  for(const change of [
    {jurisdiction:'CA'},{jurisdiction:''},{scope:'actual'},{scope:true},{date:'2026-11-28'},
    {date:'2026-02-29'},{date:new Date('2026-11-27')},{date:''},{topicId:'toString'},
    {entityId:'stago'},{facts:['x']},{facts:{origin:'yes'}},{facts:{unknownKey:'reported-present'}},
  ]){
    const result=screenAdministrative({...context,...change});
    assert.equal(result.status,'not-assessed',JSON.stringify(change));
    assert.deepEqual(result.checks,[]);
    assert.equal(result.version,null);
  }
});

test('missing data and substituted records never pass the CBP evidence review',()=>{
  const context={...baseline,topicId:'cbp-invoice',facts:{description:'reported-present',origin:'different-record'}};
  const result=screenAdministrative(context);
  assert.equal(result.status,'evidence-incomplete');
  assert.deepEqual(result.checks,[
    {id:'description',state:'reported-present'},{id:'quantity',state:'unknown'},{id:'origin',state:'different-record'},
  ]);
});

test('conflict takes priority without erasing other gaps',()=>{
  const result=screenAdministrative({...baseline,topicId:'cbp-invoice',facts:{origin:'conflicting',description:'different-record'}});
  assert.equal(result.status,'evidence-conflict');
  assert.deepEqual(result.checks.map(c=>c.state),['different-record','unknown','conflicting']);
});

test('each topic can report its exact selected fields without passing judgment',()=>{
  for (const t of dataset.topics){
    const facts=Object.fromEntries(t.checks.map(c=>[c.id,'reported-present']));
    const result=screenAdministrative({...baseline,date:t.asOf,topicId:t.id,facts});
    assert.equal(result.status,'reported-complete-for-review');
    assert.deepEqual(result.checks,t.checks.map(c=>({id:c.id,state:'reported-present'})));
    assert.deepEqual(Object.keys(result).sort(),['checks','missing','outside','status','topicId','version']);
  }
  const registration=dataset.topics.find(t=>t.id==='fda-registration');
  assert.match(registration.checks[0].citations[0].summary,/does not denote approval/);
  const decision=dataset.topics.find(t=>t.id==='fda-510k');
  assert.match(decision.checks[0].citations[0].summary,/does not denote official FDA approval/);
});

test('agency guidance capture is distinct from eCFR dates and an old topic’s facts do not transfer',()=>{
  const context={...baseline,topicId:'fda-udi'};
  assert.equal(screenAdministrative(context).status,'not-assessed');
  assert.equal(screenAdministrative({...context,date:'2026-12-02'}).status,'evidence-incomplete');
  assert.equal(screenAdministrative({...context,date:'2026-12-02',facts:{registration:'reported-present'}}).status,'not-assessed');
  assert.equal(screenAdministrative({...baseline,topicId:'fda-udi',date:'2018-03-23'}).status,'not-assessed');
});

test('exact date coverage reconciles original observations versus annual editions, without intervals', () => {
  const days=['2025-04-01','2026-04-01','2026-11-27','2026-11-30'];
  assert.equal(datedReference.capturedOn,'2026-12-02');
  assert.deepEqual(datedReference.records.map(row=>row.topicId),['fda-registration','fda-510k','cbp-invoice']);
  for(const row of datedReference.records){
    const versions=administrativeDateCoverage(row.topicId);
    assert.deepEqual(versions.map(v=>v.date),days);
    assert.equal(row.annualEdition.editionDate,days[0]);
    assert.match(row.annualEdition.url,/^https:\/\/www\.govinfo\.gov\/content\/pkg\/CFR-2025/);
    assert.match(row.annualEdition.sha256,/^[0-9a-f]{64}$/);
    assert.ok(row.annualEdition.byteCount>0);
    assert.equal(new Set(row.observations.map(o=>o.sha256)).size,1);
    for(const [i,v] of versions.entries()){
      assert.equal(v.kind,'editorial-observation');
      assert.equal(v.effectiveFrom,null);
      assert.equal(v.effectiveThrough,null);
      assert.equal(v.observation.observedOn,days[i]);
      assert.match(v.observation.sha256,/^[0-9a-f]{64}$/);
      assert.ok(v.observation.byteCount>0);
      assert.ok(v.observation.originalUrl.includes('/full/'+days[i]+'/'));
      assert.ok(v.observation.auditUrl.includes('/on/'+days[i]+'/'));
      assert.equal(Boolean(v.annualEdition),i===0);
      const result=screenAdministrative({...baseline,topicId:row.topicId,date:days[i]});
      assert.equal(result.status,'evidence-incomplete'); // Date provenance isn't evidence of supplied facts.
      assert.deepEqual(result.version,v);
    }
    for(const date of ['2025-03-31','2025-04-02','2026-03-31','2026-04-02','2026-11-28','2026-11-29','2026-12-01','2026-12-02','2027-01-01']){
      const result=screenAdministrative({...baseline,topicId:row.topicId,date});
      assert.equal(result.status,'not-assessed');
      assert.deepEqual(result.checks,[]);
      assert.equal(result.version,null);
    }
  }
  assert.deepEqual(administrativeDateCoverage('fda-udi').map(v=>[v.date,v.kind]),[['2026-12-02','agency-capture']]);
  assert.deepEqual(administrativeDateCoverage('toString'),[]);
  assert.ok(dataset.referrals.every(r=>administrativeDateCoverage(r.id).length===0));
});

test('even an exact material, family, entity, origin or amount does not enter evaluator inputs',()=>{
  for(const input of [{ref:'39430'},{material:'Plastic'},{family:'Cuvette'},{amount:1},{assessedPermit:true},{facts:{ref:'39430'}}]){
    const result=screenAdministrative({...baseline,topicId:'cbp-invoice',...input});
    assert.equal(result.status,'not-assessed');
    assert.equal(result.version,null);
    assert.deepEqual(result.checks,[]);
  }
});

test('the documented 1977 FDA issuance has its own dates and exact locators but never opens a scenario period',()=>{
  const registration=administrativeOriginalIssuance('fda-registration');
  const decision=administrativeOriginalIssuance('fda-510k');
  assert.equal(registration.publishedOn,'1977-08-23');
  assert.equal(registration.statedEffectiveOn,'1977-09-22');
  assert.equal(registration.dateLocator,'42 FR 42520, physical PDF page 194');
  assert.equal(registration.sectionLocator,'§ 807.39, 42 FR 42528, physical PDF page 202');
  assert.equal(decision.sectionLocator,'§ 807.97, 42 FR 42530, physical PDF page 204');
  assert.equal(registration.sha256,decision.sha256);
  assert.equal(administrativeOriginalIssuance('cbp-invoice'),undefined);
  assert.equal(administrativeOriginalIssuance('fda-udi'),undefined);
  assert.equal(administrativeOriginalIssuance('toString'),undefined);
  assert.equal(screenAdministrative({...baseline,topicId:'fda-registration',date:registration.statedEffectiveOn}).status,'not-assessed');
});
