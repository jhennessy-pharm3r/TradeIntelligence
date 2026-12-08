import assert from 'node:assert/strict';
import {test} from 'node:test';
import {selectSthemoContexts} from '../src/organization-procurement/sthemo-funding-and-framework.ts';
const r=(q,jurisdiction='',page='products',record='')=>({q,jurisdiction,page,record});
const ids=(...a)=>selectSthemoContexts(r(...a)).map(x=>x.id);
test('common model connects three source records without merging award, project, framework or purchase',()=>{
 assert.deepEqual(ids('sthemO 301'),['303750','306805','M_2391']);
 const awards=selectSthemoContexts(r('sthemo 301','US','organization'));
 assert.deepEqual(awards.map(x=>[x.id,x.awarder,x.announcedUsd,x.period]),[
 ['303750','Diagnostica Stago',69842,['2025-06-25','2026-10-31']],
 ['306805','Diagnostica Stago, Inc.',50947,['2025-10-20','2026-04-30']]]);
 assert.deepEqual(ids('m_2391 lot 6','FR'),['M_2391']);
 assert.deepEqual(ids('303750','FR'),[]);
 assert.deepEqual(ids('sthemo 301','CZ'),[]);
 assert.deepEqual(ids('M_2391 lot 1'),[]);
 assert.deepEqual(ids('PRO00118436'),[]);
 assert.deepEqual(ids('DG-59018'),[]);
 assert.deepEqual(ids('59018'),[]);
 assert.deepEqual(ids('sthemo 301','US','trade'),[]);
 assert.deepEqual(ids('sthemo 301','US','products','record-1'),[]);
});
