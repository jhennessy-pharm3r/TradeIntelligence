import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {getFdaRegistrationReference} from '../src/fda-registration-reference.ts';
import {parseRoute} from '../src/model.ts';

const input=(path)=>readFileSync(new URL(path,import.meta.url));
const receipt=input('../lanes/f-i-cfr-807-39/receipt.json');
const runtime=JSON.parse(input('../lanes/f-i-cfr-807-39-reader/runtime.json'));
const route=parseRoute('#/regulation?country=US');

test('the public reference projects only dated citations and factual observations from the exact archived receipt',()=>{
  assert.equal(createHash('sha256').update(receipt).digest('hex'),'2554d5620cfe74604173672c3215cb98f9caf7a927b926a326d42adf12ab6acf');
  const {citation,observations,sources}=JSON.parse(receipt);
  assert.deepEqual(runtime,{citation,observations,sources:sources.map(({kind,url,sha256,locator,annualEditionAsOf,requestedAsOf})=>JSON.parse(JSON.stringify({kind,url,sha256,locator,annualEditionAsOf,requestedAsOf})))});
  assert.equal(sources.length,4);
  assert.equal(sources[2].sha256,sources[3].sha256);
  assert.deepEqual(getFdaRegistrationReference(route),runtime);
});

test('FDA registration archival reader stays out of unrelated jurisdictions, selected findings and other pages',()=>{
  for(const other of [{page:'evidence'},{page:'products'},{page:'organization'},{jurisdiction:'CA'},{jurisdiction:'IE'},{record:'some-claim'},{q:'2245451'},{q:'stago-company'}]){
    assert.equal(getFdaRegistrationReference({...route,...other}),undefined);
  }
  for(const q of ['807.39',' registration ','approval','Misbranding']){
    assert.ok(getFdaRegistrationReference({...route,q}));
  }
  assert.ok(getFdaRegistrationReference({...route,jurisdiction:''}));
});
