import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const source=read('../lanes/b-h-pharmac-december-coverage/receipt.json');
const projected=read('../src/pharmac-december-coverage.runtime.json');

test('December schedule projection preserves each dated workbook count separately',()=>{
  for(const key of ['publisher','landing','publishedAsLabelled','effectiveAsLabelled','checked']) assert.equal(projected[key],source[key]);
  assert.deepEqual(projected.workbooks.map(w=>[w.rows,w.matchedRows]),source.files.map(f=>[f.rows,f.matchedRows]));
  assert.deepEqual(projected.workbooks.map(w=>Object.keys(w).sort()),Array(2).fill(['label','matchedRows','rows']));
});
