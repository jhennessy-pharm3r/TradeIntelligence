import assert from 'node:assert/strict';
import {test} from 'node:test';
import {esBorme2016Evidence as select, esBormeEvidence} from '../src/es-borme-registered-office.ts';
const route=(q='',jurisdiction='ES',page='organization',record='')=>({page,q,jurisdiction,record});
test('2016 shareholder and office notices are exact dated observations on the same sheet',()=>{
 const rows=select(route('H B 414823')); assert.deepEqual(rows.map(n=>n.number),['63914','451851']);
 assert.equal(rows[0].kind,'shareholder'); assert.equal(rows[1].kind,'registered-office');
 assert.deepEqual(rows.map(n=>[n.recorded,n.published]),[['2016-02-04','2016-02-12'],['2016-11-02','2016-11-11']]);
 assert.deepEqual(select(route('BORME notice 63914')).map(n=>n.number),['63914']);
 assert.deepEqual(select(route('BORME-A-2016-215-08')).map(n=>n.number),['451851']);
 assert.equal(esBormeEvidence(route('H B 414823')).notices[1].noticeNumber,'4990');
 for(const x of [route('6391'),route('B86141009'),route('63914','CA'),route('63914','ES','products'),route('63914','ES','organization','any')]) assert.deepEqual(select(x),[]);
});
