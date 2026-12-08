import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const r=read('../lanes/h-chile-coagulation-award-boundaries/receipt.json');
const d=read('../src/organization-procurement/chile-santa-cruz-2017-award.runtime.json');
test('projects only the original Santa Cruz award and bounded line, never the indexed reference or supplier',()=>{
 const santa=r.cases.find(z=>z.tender==='2107-173-LE17');
 assert.equal(d.source,santa.originals['award.json'].url);
 assert.deepEqual(d.award,{...Object.fromEntries(['id','date','currency','amount'].map(k=>[k,santa.award[k]])),supplierCount:santa.award.supplierIds.length});
 assert.deepEqual(d.line,Object.fromEntries(['id','quantity','unitPrice','description'].map(k=>[k,santa.selectedLine[k]])));
 assert.equal(d.line.quantity*d.line.unitPrice,731262);
 assert.ok(!/39430|39668|898-115-LR22|898-3796-SE25/.test(JSON.stringify(d)));
});
