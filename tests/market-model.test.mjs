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

test('market full-period reuse preserves original row order, weights and filters',()=>{
 const f=parseMarket('#/market?period=2026-08');
 assert.strictEqual(select(sample,f,'2026-08'),sample);
 assert.strictEqual(select(sample,parseMarket('#/market')),sample);
 const all=[...sample,...facts([{period:'2026-09',rows:[['123','55ABC','CA','FDA refusal','W36',17]]}])];
 assert.deepEqual(select(all,f),sample);
 assert.deepEqual(select(sample,{...f,category:'Pharmaceutical necessities',origin:'CA'},'2026-08'),[sample[0],sample[2]]);
 assert.equal(summarize(all).total,29);
 assert.equal(summarize(all).refusal,19);
 assert.deepEqual(summarize(all).ranks.week,[['2026-08 W31',9],['2026-08 W32',3],['2026-09 W36',17]]);
});
