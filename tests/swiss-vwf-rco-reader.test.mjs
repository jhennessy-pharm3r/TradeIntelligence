import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {scopedLotNotices} from '../src/eof-invima-lot-notices.ts';
import {parseRoute} from '../src/model.ts';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const source=read('../lanes/d-j-vwf-rco-2019-notice/receipt.json');
const published=read('../src/swiss-vwf-rco.runtime.json');
const view=hash=>scopedLotNotices(parseRoute('#/'+hash));
test('Swiss projection retains only the dated original and the four printed lot/expiry pairs',()=>{
  const {url,sha256,publisher}=source.verifiedOriginal;
  const keys=['checkedUtcDate','manufacturerAction','product','reference','manufacturerLetterDate','actionType','lots'];
  assert.deepEqual(published,{...Object.fromEntries(keys.map(k=>[k,source[k]])),url,sha256,publisher,jurisdiction:'CH'});
  for(const hash of ['regulation?q=01191','regulation?q=202469&country=CH','regulation?q=RC-18-0003&country=CH'])assert.deepEqual(view(hash).swiss,published);
  for(const hash of ['regulation?q=01191&country=CO','regulation?q=272955','regulation?country=US','products?q=01191'])assert.equal(view(hash)?.swiss,undefined);
  assert.equal(view('regulation?q=202469&country=CH').sharedPrintedLot,undefined);
  assert.equal(view('regulation?q=272955').sharedPrintedLot,'272955');
});
