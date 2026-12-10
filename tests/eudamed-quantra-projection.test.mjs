import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=(path)=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
test('Quantra browser projection contains only dated administrative identity evidence',()=>{
 const receipt=read('lanes/d-i-eudamed-quantra-20261210/receipt.json');
 const runtime=read('src/eudamed-quantra.runtime.json');
 assert.deepEqual(Object.keys(runtime).sort(),['basicDi','documentation','manufacturer','rows','usComparators']);
 assert.equal(runtime.basicDi,receipt.scope.basicDi);
 assert.deepEqual(runtime.manufacturer,['Hemosonics LLC',receipt.scope.manufacturerSrn]);
 assert.equal(runtime.documentation,receipt.extract.documentation);
 assert.deepEqual(runtime.usComparators,['00850003761039','00850003761107']);
 assert.equal(runtime.rows.length,5);
 assert.equal(new Set(runtime.rows.map(row=>row[0])).size,5);
 assert.deepEqual(runtime.rows,receipt.eu.map(row=>[
  row.PRIMARY_DI,row.REFERENCE,row.TRADE_NAME,row.UUID,
  receipt.us.some(us=>us.di===row.PRIMARY_DI&&us.status===200&&us.versionModelNumber===row.REFERENCE)
 ]));
 assert.deepEqual(runtime.rows.filter(r=>r.at(-1)).map(r=>r[0]),['10850003761043']);
 const serialized=JSON.stringify(runtime);
 for(const s of ['deviceDescription','publicDeviceRecordKey','publicVersionDate','sha256','Quantra Desktop Remote Viewer','Quantra Cleaning Cartridge'])
  assert.equal(serialized.includes(s),false,s);
});
