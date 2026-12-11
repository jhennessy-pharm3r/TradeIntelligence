import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';

const file=(path)=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const v=file('../src/organization-procurement/us-stago-federal-awards.json');
const p=file('../lanes/j-i-us-stago-federal-procurement/source-pins.json');

test('public awards preserve one exact legal recipient, separate parent identifiers, and source-owned links',()=>{
  assert.equal(v.recipientUEI,'ND7MY2A4ZUE9');
  assert.equal(v.capturedOn,p.capturedOn);
  assert.equal(v.awards.length,7);
  assert.equal(new Set(v.awards.map(r=>r.id)).size,7);
  assert.equal(v.awards.filter(r=>r.kind==='BPA CALL').length,6);
  assert.equal(v.awards.filter(r=>r.place===r.recipientCity).length,6);
  for(const a of v.awards){
    const s=p.sources.find(x=>x.generatedId.split('_')[2]===a.id);
    assert.equal(a.parent,s.generatedId.split('_')[4]);
    assert.equal(a.source,'https://www.usaspending.gov/award/'+s.generatedId+'/');
    assert.equal(Object.hasOwn(a,'outlayCents'),false);
    assert.equal(Object.keys(a).some(k=>/address|zip|phone|contact/i.test(k)),false);
    assert.equal(a.actions[0].date,a.signed);
    assert.equal(a.actions[0].mod,'0');
    assert.equal(a.actions.reduce((n,r)=>n+r.cents,0),a.obligationCents);
  }
  assert.equal(v.awards.flatMap(a=>a.actions).length,20);
});

test('funding, options, and performance geography stay different source fields',()=>{
  const pa=v.awards.find(a=>a.id==='36C24426N0469'), dod=v.awards.find(a=>a.id==='W81K0221F0197'), opts=v.awards.find(a=>a.id==='36C24527N0049');
  assert.equal(pa.place,'Lebanon, PA');
  assert.equal(pa.recipientCity,'Parsippany, NJ');
  assert.deepEqual(pa.actions.map(a=>a.cents),[7206614,3604648]);
  assert.equal(pa.obligationCents,10811262);
  assert.equal(dod.actions.filter(a=>a.type==='EXERCISE AN OPTION'&&a.cents===0).length,4);
  assert.equal(dod.actions.filter(a=>a.cents===11975376).length,5);
  assert.equal(opts.obligationCents,5796380);
  assert.equal(opts.allOptionsCents,5796384);
});

test('Parker order and VA parent/call keep separate source-specific dollars and exact keys',()=>{
  const rows=file('../src/organization-procurement/us-stago-federal-followon.json');
  assert.equal(new Set([...v.awards,...rows].map(r=>r.id)).size,10);
  const [parker,parent,call]=rows;
  assert.equal(parker.id,'75H71226F80039');
  assert.equal(parker.place,'Parker, AZ');
  assert.equal(parker.obligationCents,2088516);
  assert.equal(parker.actions[1].mod,'P00001');
  assert.equal(parker.actions[1].cents,0);
  assert.equal(parent.id,call.parent);
  assert.equal(parent.kind,'BPA');
  assert.equal(parent.place,null);
  assert.equal(parent.obligationCents,0);
  assert.equal(parent.allOptionsCents,21500000);
  assert.equal(parent.samNotice.amountCents,14170860);
  assert.equal(call.obligationCents,2834172);
  assert.equal(call.place,call.recipientCity);
  for(const r of rows)assert.equal(r.actions.reduce((n,x)=>n+x.cents,0),r.obligationCents);
});

test('BPA activity only links the already known VA child and does not convert an empty result into zero spend',()=>{
  const x=file('../src/organization-procurement/us-stago-bpa-activity.json');
  assert.equal(x.award.id,'HT942525A0004');
  assert.equal(x.award.parent,null);
  assert.equal(x.award.obligationCents,0);
  assert.equal(x.award.allOptionsCents,130000000);
  assert.deepEqual(x.activity.HT942525A0004,[]);
  assert.deepEqual(x.activity['36C25726A0032'],['36C25726N0423']);
  const existing=[...v.awards,...file('../src/organization-procurement/us-stago-federal-followon.json')];
  assert.equal(existing.filter(r=>r.id==='36C25726N0423').length,1);
  assert.equal(new Set([...existing,x.award].map(r=>r.id)).size,11);
});
