import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
const read=(name)=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'));
test('exact 19 STA identities project without original audit fields',()=>{
 const audit=read('lanes/d-i-eudamed-sta-instruments-20261210/receipt.json');
 const view=read('src/eudamed-sta-instruments.runtime.json');
 assert.deepEqual(Object.keys(view).sort(),['groups','manufacturer','rows','source']);
 assert.equal(view.rows.length,19);
 assert.equal(new Set(view.rows.map(r=>r[0])).size,19);
 assert.deepEqual(view.rows.filter(r=>r[5]).map(r=>r[2]),['58989','58990','59010','59013','59026','59027']);
 assert.deepEqual(view.rows,audit.rows.map(({eu,us})=>[eu.PRIMARY_DI,eu.BASIC_UDI,eu.REFERENCE,eu.TRADE_NAME,eu.UUID,us.status===200?us.brandName:null]));
 assert.equal(view.rows.filter(r=>r[1]==='3607450INST0003UH').length,5);
 assert.equal(view.rows.filter(r=>r[1]==='3607450INST0004UK').length,14);
 const s=JSON.stringify(view);
 for(const field of ['publicDeviceRecordKey','deviceDescription','compressedBytes','sha256','status','bytes'])
  assert.equal(s.includes(field),false,field);
});
