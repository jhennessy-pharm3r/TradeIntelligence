import assert from 'node:assert/strict';
import {test} from 'node:test';
import {selectFreeProteinSRelated} from '../src/free-protein-s-related-notices.ts';
import {selectFreeProteinSEvidence} from '../src/free-protein-s-safety-evidence.ts';

const r=(q,jurisdiction='',page='products',record='')=>({q,jurisdiction,page,record});
const ids=(...args)=>selectFreeProteinSRelated(r(...args)).map(v=>[v.country,v.kind]);
test('additional authorities distinguish copies from related reports without creating lot rows',()=>{
 assert.deepEqual(ids('STA Liatest Free Protein S'),[
  ['IE','same-manufacturer-notice'],['RO','same-manufacturer-notice'],['CO','related-safety-report']]);
 assert.deepEqual(ids('RIS-25-0064').map(x=>x[0]),['IE','RO']);
 assert.deepEqual(ids('RDI2603-00050','CO'),[['CO','related-safety-report']]);
 for(const q of ['00516','00527','273426','98394','2020RD-0006322','2024RD-0009009'])assert.deepEqual(ids(q,'CO'),[]);
 assert.deepEqual(ids('39-2026','GB'),[]);
 assert.deepEqual(ids('RIS-25-0064','IE','trade'),[]);
 assert.deepEqual(ids('RIS-25-0064','IE','regulation','a-record'),[]);
 assert.equal(selectFreeProteinSEvidence(r('39-2026','CO')),undefined);
 assert.deepEqual(selectFreeProteinSEvidence(r('Free Protein S')).reports.map(r=>r.rows.length),[4,11,11,0]);
});
