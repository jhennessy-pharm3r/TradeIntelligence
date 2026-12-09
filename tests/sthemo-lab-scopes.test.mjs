import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const raw=readFileSync(new URL('../lanes/d-j-i-fr-cofrac-sthemo-method-scopes/original-receipt-narrow.json',import.meta.url),'utf8');
const receipt=JSON.parse(raw);
test('Cofrac sthemO lab details keep two facilities and separate reagent and date scopes',()=>{
  assert.deepEqual(receipt.labs.map(l=>[l.dossier,l.version,l.city]),[['8-3318',23,'Paris'],['8-3367',55,'Nîmes']]);
  const [paris,nimes]=receipt.labs;
  assert.equal(paris.precision,'day'); assert.equal(paris.observed,'2026-06-09');
  assert.equal(nimes.precision,'month'); assert.equal(nimes.observed,'2025-03');
  assert.deepEqual(paris.reagents.map(r=>[r.reference,r.page]),[['01234',34],['01218',35]]);
  assert.deepEqual(nimes.reagents,[]);
  for(const l of receipt.labs){
    assert.deepEqual(l.models,['sthemO 201','sthemO 301']);
    assert.equal(new Set(l.locators.map(s=>s.url)).size,l.locators.length);
    assert.ok(l.locators.every(s=>s.url.startsWith('https://tools.cofrac.fr/')));
  }
  assert.equal(new Set(receipt.sources.map(s=>s.sha256)).size,6);
  assert.doesNotMatch(raw,/59018|59032|UDI-DI|(?:@|serial)|place du professeur/i);
});

const [{selectSthemoLabEvidence},{selectQuantraLabEvidence},{parseRoute}]=await Promise.all([
 import('../src/sthemo-laboratory-evidence.ts'),import('../src/quantra-laboratory-evidence.ts'),import('../src/model.ts')
]);
const group=JSON.parse(readFileSync(new URL('../lanes/d-j-i-fr-cofrac-four-sthemo-methods-20261209/narrow-receipt.json',import.meta.url),'utf8'));
test('four family-only scopes are not inferred as exact analyzer models',()=>{
 const st=q=>selectSthemoLabEvidence(parseRoute(q));
 const qt=q=>selectQuantraLabEvidence(parseRoute(q));
 assert.equal(st('#/products?country=FR&q=sthemo').length,6);
 for(const model of [201,301])assert.equal(st('#/products?country=FR&q=sthemo+'+model).length,2);
 assert.deepEqual(st('#/products?country=FR&q=00673'),[]);
 assert.deepEqual(st('#/products?country=US&q=8-2607'),[]);
 const actual=st('#/products?country=FR&q=sthemo').slice(2);
 assert.deepEqual(actual.map(x=>x.sources.map(s=>s.url)),group.sthemoFamilyOnly.map(x=>x.locators));
 assert.equal(group.sthemoFamilyOnly[1].distinctDocumentedInstruments,2);
 assert.doesNotMatch(JSON.stringify(group),/\b[0-9]{10}\b|UDI-DI|STAR MAX/);
 const [s]=st('#/products?country=FR&q=8-2607'),[q]=qt('#/products?country=FR&q=8-2607');
 assert.match(s.observation,/sthemO for D-dimer Liatest.*separate VIDAS D-dimer method/);
 assert.match(q.observation,/operating theatre.*LHEM AHEMO 0142/);
 assert.notEqual(s.id,q.id);
 assert.deepEqual(q.sources.map(x=>x.url),group.limogesQuantra.locators);
 assert.equal(st('#/products?country=FR&q=LHEM+AHEMO+0142').length,0);
 assert.equal(qt('#/products?country=FR&q=LHEM+AHEMO+0034').length,0);
});
