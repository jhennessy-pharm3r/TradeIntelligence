import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const data=JSON.parse(readFileSync(new URL('../src/organization-procurement/ector-windom-stago.json',import.meta.url),'utf8'));
const {ector,windom}=data;

test('Ector approval and Windom acquisition occupy separate administrative grains',()=>{
  assert.deepEqual(Object.keys(data),['ector','windom']);
  assert.notEqual(ector.key,windom.key);
  assert.equal(ector.quantity,2);
  assert.equal(ector.analyzerCents+ector.interfaceCents,ector.totalCents);
  assert.equal(ector.totalCents,9140800);
  assert.equal(windom.lineCents,3692700);
  assert.equal(windom.fiscalYear,'FY2026');
  assert.equal(windom.month,'November');
  assert.equal(Object.hasOwn(windom,'quantity'),false);
  assert.equal(Object.hasOwn(windom,'date'),false);
});

test('exact publisher links preserve case coverage without duplicating the acquisition line',()=>{
  assert.deepEqual(ector.sources.map(s=>s.page),[93,6]);
  assert.deepEqual(windom.sources.map(s=>s.page),[19,23,21]);
  const all=[...ector.sources,...windom.sources];
  assert.equal(new Set(all.map(s=>s.url)).size,5);
  assert.deepEqual(all.map(s=>new URL(s.url).hostname),
    ['www.mchodessa.com','www.mchodessa.com','windomareahealth.org','windomareahealth.org','windomareahealth.org']);
  for(const s of all)assert.equal(new URL(s.url).hash,`#page=${s.page}`);
});
