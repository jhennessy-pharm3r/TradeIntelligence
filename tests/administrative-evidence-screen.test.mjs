import assert from 'node:assert/strict';
import test from 'node:test';
import {dataset,screenAdministrative} from '../lanes/f-administrative/screen.mjs';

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
    assert.deepEqual(Object.keys(result).sort(),['checks','missing','outside','status','topicId']);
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
