import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {selectExpertCorScope,expertCorEvidence} from '../src/expertcor-record-scope.ts';
const r=(q,jurisdiction='',extra={})=>({page:'products',q,jurisdiction,record:'',...extra});
test('North American identifier, exact model, and global catalogue scope are separate',()=>{
 assert.deepEqual(selectExpertCorScope(r('01306','US')),{us:true,global:false});
 assert.deepEqual(selectExpertCorScope(r('00864608000226')),{us:true,global:false});
 assert.deepEqual(selectExpertCorScope(r('01494')),{us:false,global:true});
 assert.deepEqual(selectExpertCorScope(r('ExpertCor Routine')),{us:true,global:true});
 assert.equal(expertCorEvidence.nlmRecord.catalogueFieldAsFiled,null);
 assert.equal(expertCorEvidence.globalRowJoinedToNlmIdentifier,false);
});
test('avoid partial references, other countries and unrelated records',()=>{
 for(const v of [r('0130'),r('ExpertCor DDI'),r('01494','US'),r('01306','CA'),r('01494','CH'),r('01306','',{page:'organization'}),r('01306','',{record:'other'})])
  assert.equal(selectExpertCorScope(v),null);
});
test('reader uses the exact independently retained source receipt',()=>{
 const b=readFileSync(new URL('../lanes/d-i-dsrv-expertcor-udi-20261211/receipt.json',import.meta.url));
 assert.equal(createHash('sha256').update(b).digest('hex'),'58c6295a2b885e31cb7856e82b582ee9b97b5af0184f6ce6a306184c6f2b05e3');
});
