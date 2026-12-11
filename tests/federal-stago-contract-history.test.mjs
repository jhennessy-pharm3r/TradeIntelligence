import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const runtimePath=new URL('../lanes/g-j-ca-federal-stago-contract-reader/runtime.json',import.meta.url);
const r=JSON.parse(readFileSync(runtimePath,'utf8'));
test('CanadaBuys reader projects the exact pinned source audit and separate witnesses',()=>{
 execFileSync('python',[new URL('./project.py',runtimePath).pathname,'--check']);
 assert.equal(r.cases.length,8);
 assert.equal(r.cases.flatMap(c=>c.revisions).length,28);
 assert.equal(new Set(r.cases.map(c=>c.id)).size,r.cases.length);
 assert.deepEqual(r.separatelyAvailable.map(c=>c.id),['W6369-17A013/001/PV']);
 assert.ok(!r.cases.some(c=>c.id==='W6369-17A013/001/PV'));
 assert.ok(!/contactInfo|mailto:|supplierAddress/.test(JSON.stringify(r)));
});
test('record amounts, totals, printed heading and actual revision labels stay distinct',()=>{
 const later=r.cases.find(c=>c.id==='CW2405418');
 assert.deepEqual(later.revisions.map(x=>[x.revision,x.fields.activity,x.fields.recordAmount,x.fields.reportedTotal,x.locators.length]),[
  ['000','Original','11247.60','22495.20',2],['001','Amendment','11247.60','22495.20',2],
 ]);
 assert.equal(later.revisions[0].fields.webRecord.labelAsPrinted,'Amendment value');
 assert.equal(later.revisions[0].fields.amendmentDate,null);
 const stand=r.cases.find(c=>c.id==='W6369-19A026/001/PV');
 assert.equal(stand.revisions.length,9);
 assert.match(stand.revisions.at(-1).fields.webRecord.printedHeading,/Amend 007/);
 assert.equal(stand.revisions.at(-1).revision,'008');
});
