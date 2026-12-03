import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseMarket,marketHref,facts,select,summarize,csv} from '../src/market/market-model.ts';
const sample=facts([{period:'2026-08',rows:[['123','55ABC','CA','FDA refusal','W31',2],['456','60ABC','US','FDA may proceed','W31',7],['123','55ABC','CA','FDA release','W32',3]]}]);
test('market selection keeps distinct grains, aggregates and public route in sync',()=>{
 const f=parseMarket('#/market?origin=CA&view=companies');
 assert.deepEqual(parseMarket(marketHref(f)),f);
 const x=select(sample,f),s=summarize(x);
 assert.equal(s.total,5);assert.equal(s.feis,1);assert.equal(s.codes,1);assert.equal(s.refusal,2);assert.equal(s.origins,1);
 assert.equal(s.ranks.origin[0][1],5);assert.equal(s.ranks.week.reduce((n,r)=>n+r[1],0),5);
 assert.equal(select(sample,{...f,fei:'456'}).length,0);
 assert.equal(parseMarket('#/products'),null);
 assert.equal(parseMarket('#/market?origin=unknown&fei=private@example.com').fei,'');
 assert.match(csv(x,'a'.repeat(40)),/reviewed-upstream/);
});
