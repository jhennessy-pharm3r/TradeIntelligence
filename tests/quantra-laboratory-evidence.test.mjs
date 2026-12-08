import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {quantraLabEvidence,selectQuantraLabEvidence} from '../src/quantra-laboratory-evidence.ts';
const select=hash=>selectQuantraLabEvidence(parseRoute(hash));
test('Quantra lab evidence keeps scopes, reported use and a withdrawn study distinct',()=>{
 const all=select('#/products?q=Quantra');
 assert.equal(all.length,5);
 assert.deepEqual(all.map(row=>row.kind),['scope','scope','scope','reported-use','withdrawn-study']);
 assert.equal(new Set(all.map(row=>row.id)).size,5);
 assert.equal(select('#/products?q=Quantra&country=FR').length,3);
 assert.equal(select('#/products?q=Quantra&country=EE')[0].kind,'reported-use');
 assert.equal(select('#/products?q=Quantra&country=GB')[0].kind,'withdrawn-study');
 assert.equal(select('#/products?q=Orl%C3%A9ans').length,1);
 assert.equal(select('#/products?q=Mustam%C3%A4e').length,1);
 assert.equal(select('#/products?q=KT-0010').length,1);
 assert.equal(select('#/products?q=KT-0022')[0].id,'ee-eak-m008');
 assert.equal(select('#/products?q=NCT04274699')[0].id,'gb-nct04274699');
 assert.ok(quantraLabEvidence.filter(row=>row.kind==='scope').every(row=>row.sources.length===2));
 assert.match(quantraLabEvidence[2].sources[0].url,/#page=19$/);
 assert.match(quantraLabEvidence[2].sources[1].url,/#page=20$/);
 for(const hash of ['#/products','#/products?q=Quantra&country=US','#/products?q=Quantra&record=unknown',
  '#/products?q=3000000028','#/products?q=stago','#/products?q=KT-0010&country=FR','#/regulation?q=Quantra','#/trade?q=Quantra']){
  assert.deepEqual(select(hash),[],hash);
 }
});
