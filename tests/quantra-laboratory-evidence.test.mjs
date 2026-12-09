import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {quantraLabEvidence,selectQuantraLabEvidence} from '../src/quantra-laboratory-evidence.ts';
const select=hash=>selectQuantraLabEvidence(parseRoute(hash));
test('Quantra lab evidence keeps scopes, reported use, completed studies and withdrawal distinct',()=>{
 const all=select('#/products?q=Quantra');
 assert.equal(all.length,7);
 assert.deepEqual(all.map(row=>row.kind),['scope','scope','scope','reported-use','withdrawn-study','published-study','published-study']);
 assert.equal(new Set(all.map(row=>row.id)).size,7);
 assert.equal(select('#/products?q=Quantra&country=FR').length,3);
 assert.equal(select('#/products?q=Quantra&country=EE')[0].kind,'reported-use');
 assert.equal(select('#/products?q=Quantra&country=GB')[0].kind,'withdrawn-study');
 assert.equal(select('#/products?q=Orl%C3%A9ans').length,1);
 assert.equal(select('#/products?q=Mustam%C3%A4e').length,1);
 assert.equal(select('#/products?q=KT-0010').length,1);
 assert.equal(select('#/products?q=KT-0022')[0].id,'ee-eak-m008');
 assert.equal(select('#/products?q=NCT04274699')[0].id,'gb-nct04274699');
 const ch=select('#/products?q=QPlus&country=CH');
 const us=select('#/products?q=QPlus&country=US');
 assert.deepEqual(ch.map(x=>x.id),['ch-nct04210830']);
 assert.deepEqual(us.map(x=>x.id),['us-nct03152461']);
 assert.equal(select('#/products?q=QPlus').length,3);
 assert.equal(select('#/products?q=QStat&country=CH').length,0);
 assert.equal(select('#/products?q=KT-0010&country=CH').length,0);
 assert.match(ch[0].observation,/at no charge/);
 assert.match(ch[0].boundary,/38 participants enrolled.*72 pairs.*35 participants/);
 assert.match(us[0].boundary,/302 consented.*25 who did not complete.*277 eligible/);
 assert.match(us[0].sources[0].label,/review, page 17$/);
 assert.equal(us[0].sources[0].url,'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/denovo.cfm?id=DEN180017');

 assert.ok(quantraLabEvidence.filter(row=>row.kind==='scope').every(row=>row.sources.length===2));
 assert.match(quantraLabEvidence[2].sources[0].url,/#page=19$/);
 assert.match(quantraLabEvidence[2].sources[1].url,/#page=20$/);
 for(const hash of ['#/products','#/products?q=Quantra&country=JP','#/products?q=Quantra&record=unknown',
  '#/products?q=3000000028','#/products?q=stago','#/products?q=KT-0010&country=FR','#/regulation?q=Quantra','#/trade?q=Quantra']){
  assert.deepEqual(select(hash),[],hash);
 }
});
