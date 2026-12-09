import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const v=load('../src/organization-procurement/us-stago-named-awards.json');
const r=load('../lanes/j-i-us-stago-federal-named-instruments/original-receipt-narrow.json');
test('one exact award source per case, no serial or address leakage, distinct instrument wording',()=>{
  assert.equal(v.awards.length,13);
  assert.equal(r.transactionCount,47);
  assert.equal(new Set(v.awards.map(x=>x.id)).size,13);
  for(const a of v.awards){
    const row=r.rows.find(x=>x.award===a.id);
    assert.equal(a.source,'https://www.usaspending.gov/award/'+row.generatedId+'/');
    assert.equal(a.commitmentCents,row.obligationCents);
    assert.ok(a.namedModels.length>0);
  }
  assert.doesNotMatch(JSON.stringify(v),/SN:|address_line|recipientCity|outlay/i);
  assert.deepEqual(v.awards.filter(a=>a.namedFacility).map(a=>[a.id,a.namedFacility]),[
    ['W81K0225FA128',{facility:'Madigan Army Medical Center',unit:'Core Laboratory, Department of Pathology'}]
  ]);
  assert.deepEqual(v.awards.filter(a=>a.namedModels.some(n=>n.includes('CAP PIERCING'))).map(a=>a.id),
                   ['36C26124N0179','36C26125N0222']);
  assert.deepEqual(v.awards.filter(a=>a.namedModels.includes('STA COMPACT MAX W/CAP')).map(a=>a.id),
                   ['HT001423F0142']);
});
