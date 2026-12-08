import assert from 'node:assert/strict';
import {test} from 'node:test';
import {freeProteinSLots,selectFreeProteinSEvidence} from '../src/free-protein-s-safety-evidence.ts';

const route=(q='STA Liatest Free Protein S',jurisdiction='',page='products',record='')=>({q,jurisdiction,page,record});
test('FDA tuples are an exact subset of the same manufacturer notice as hosted by IGJ and Swissmedic',()=>{
 const c=selectFreeProteinSEvidence(route());
 assert.equal(c.compareComplete,true);
 assert.deepEqual(c.reports.map(({source,rows})=>[source.country,rows.length]),[['US',4],['NL',11],['CH',11],['GB',0]]);
 assert.equal(new Set(freeProteinSLots.map(x=>x.udi)).size,11);
 assert.deepEqual(c.reports[0].rows.map(x=>x.udi),[
 '(01)03607450005165(11)241001(17)260131(10)271971(241)00516',
 '(01)03607450005165(11)250221(17)260531(10)272859(241)00516',
 '(01)03607450005165(11)250306(17)260630(10)273018(241)00516',
 '(01)03607450005165(11)250430(17)260831(10)273426(241)00516']);
 assert.deepEqual(c.reports[1].rows,c.reports[2].rows);
 assert.ok(c.reports[1].rows.filter(x=>x.ref==='00527').every(x=>!x.fda));
});
test('separate exact IDs, lots, pack sizes and countries cannot leak into held or unrelated views',()=>{
 assert.deepEqual(selectFreeProteinSEvidence(route('98394')).reports.map(s=>s.source.country),['US']);
 assert.deepEqual(selectFreeProteinSEvidence(route('RIS-25-0064')).reports.map(s=>s.source.country),['NL','CH']);
 assert.deepEqual(selectFreeProteinSEvidence(route('Vk_20260123_13')).reports.map(s=>s.source.country),['CH']);
 assert.deepEqual(selectFreeProteinSEvidence(route('38609056')).reports.map(s=>s.source.country),['GB']);
 assert.deepEqual(selectFreeProteinSEvidence(route('STA - Liatest Free Protein S 2')).reports.map(s=>s.rows.length),[4,4]);
 assert.equal(selectFreeProteinSEvidence(route('00527','US')),undefined);
 assert.equal(selectFreeProteinSEvidence(route('273426','GB')),undefined);
 assert.equal(selectFreeProteinSEvidence(route('273426','CA')),undefined);
 assert.equal(selectFreeProteinSEvidence(route('273426','NL','trade')),undefined);
 assert.equal(selectFreeProteinSEvidence(route('273426','NL','regulation','some-record')),undefined);
 assert.equal(selectFreeProteinSEvidence(route('', 'CH')),undefined);
 assert.deepEqual(selectFreeProteinSEvidence(route('273426','NL','regulation')).reports[0].rows.map(x=>x.lot),['273426']);
});
