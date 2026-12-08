import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {buildUkHmrcControlLabelView} from '../scripts/build-uk-hmrc-control-label-view.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const lane='lanes/g-uk-hmrc-control-labels/';
const receipt=read(lane+'receipt.json'), pins=read(lane+'pins.json'), listings=read('src/uk-hmrc-trader.json');
test('UK control wording reproduces all and only exact observed code-month pairs',()=>{
 const actual=buildUkHmrcControlLabelView(receipt,pins,listings);
 assert.deepEqual(actual,read('src/uk-hmrc-control-labels.json'));
 const m=new Map(actual.months.map(r=>[r[0],r]));
 const first=m.get('201712'),last=m.get('202609');
 assert.deepEqual(first[3].map(([c,,n])=>[c,n]),[['90278099',9706]]);
 assert.ok(last[3].some(([c,,n])=>c==='38221900'&&n===4001));
 const earlier=m.get('202106')[3].find(([c])=>c==='90279000')[1];
 const later=m.get('202201')[3].find(([c])=>c==='90279000')[1];
 assert.notEqual(earlier,later);
 assert.equal(actual.months.flatMap(c=>c[3]).length,392);
 assert.equal(Object.keys(actual.labels).length,72);
});
test('UK code wording fails closed for a wrong month, shortened code, or missing exact original',()=>{
 for(const transform of [
  r=>{r.records[0].month='202610';},
  r=>{r.records[0].code='30';},
  r=>{r.records[0].row=0;},
  r=>{r.records.pop();},
  r=>{r.records[0].member='SMKA122608.txt';},
 ]){
  const bad=structuredClone(receipt);transform(bad);
  assert.throws(()=>buildUkHmrcControlLabelView(bad,pins,listings));
 }
});
