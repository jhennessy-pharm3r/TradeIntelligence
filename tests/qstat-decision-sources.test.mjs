import {test} from 'node:test';
import assert from 'node:assert/strict';
import {qstatDecisionReviewFor as select} from '../src/qstat-decision-sources.ts';

const r=(page='products',q='K251404',jurisdiction='US',record='')=>({page,q,jurisdiction,record});
test('QStat source-specific numbers stay distinct in both workspaces',()=>{
 const data=select(r());
 assert.equal(select(r('regulation')),data);
 assert.equal(select(r('regulation',' Quantra  QStat Cartridge ')),data);
 assert.deepEqual(data.reports.map(({percent,compared,concordant})=>[percent,compared,concordant]),[[99,245,242],[92,null,null]]);
 assert.equal(data.study.obstetric,308);
 assert.equal(data.study.comparisonParticipants,14);
 assert.equal(data.reference.participants,129);
 for(const route of [r('organization'),r('products','QPlus'),r('regulation','K251404','JP'),r('products','K251404',''),r('products','K251404','US','known-record'),r('products','K25140')]) assert.equal(select(route),undefined);
});
