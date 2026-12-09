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
