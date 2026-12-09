import test from 'node:test';
import assert from 'node:assert/strict';
import a from '../src/organization-procurement/va-quantra-award.json' with {type:'json'};

test('one VA Quantra award retains base, administrative change and one exercised option as separate actions',()=>{
  assert.equal(a.case,'36C26126P0353');
  assert.equal(a.samId,'36C26126Q0193');
  assert.equal(a.recipientUEI,'PFFKCTPB2NX2');
  assert.deepEqual(a.actions.map(x=>[x.modification,x.obligationUSD]),[['0',82300],['P00001',0],['P00002',82300]]);
  assert.equal(a.actions.reduce((n,x)=>n+x.obligationUSD,0),a.publicationAmounts.obligatedUSD);
  assert.equal(a.publicationAmounts.allOptionsUSD,411500);
  assert.deepEqual(a.period,{start:'2026-04-01',currentEnd:'2028-03-31',potentialEnd:'2031-03-31'});
  assert.match(a.sources.award,/CONT_AWD_36C26126P0353_3600_-NONE-_-NONE-\/$/);
  assert.ok(!JSON.stringify(a).includes('H25-76-002'));
});
