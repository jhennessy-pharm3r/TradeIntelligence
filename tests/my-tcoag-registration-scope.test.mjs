import assert from 'node:assert/strict';
import {test} from 'node:test';
import {selectMalaysiaTcoagScope as pick} from '../src/my-tcoag-registration-scope.ts';
import receipt from '../lanes/d-j-tcoag-my-record-scope-20261209/receipt.json' with {type:'json'};
const r=(q='',jurisdiction='MY',page='products',record='')=>({q,jurisdiction,page,record});
test('historical system and separate later family preserve exact codes and roles',()=>{
 const a=pick(r());
 assert.equal(a.system.matches.length,11);
 assert.equal(new Set(a.system.matches.map(x=>x.usPrimaryDi)).size,11);
 assert.equal(a.system.id,'IVDC12493289918');
 assert.equal(a.system.validToAsPrinted,'2023-07-01');
 assert.equal(a.family.id,'IVDC5320925-199465');
 assert.deepEqual(a.family.variants.map(x=>x.code),['T1201','T1212']);
 assert.deepEqual(receipt.overlapWithinElevenUsRows,['T1201']);
 assert.equal(pick(r('T1202')).system.matches[0].historicRow,11);
 assert.deepEqual(pick(r('T1202')).family.variants,[]);
 assert.equal(pick(r('T1212')).system,undefined);
 assert.equal(receipt.canonicalAdded,0);
});
test('cross-market records only display in a qualifying evidence context',()=>{
 for(const x of [r('T1202','US'),r('T1202','MY','trade'),r('T1202','MY','products','other'),r('PT')])assert.equal(pick(x),undefined);
});
