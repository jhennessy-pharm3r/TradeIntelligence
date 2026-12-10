import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(slug,file='receipt.json')=>JSON.parse(readFileSync(new URL('../lanes/'+slug+'/'+file,import.meta.url),'utf8'));
test('EU directory measures exact receipt coverage without canonical or duplicate inflation',()=>{
 const a=read('d-i-eudamed-identities-20261210');
 const b=read('d-i-eudamed-tcoag-20261210');
 const c=read('d-i-eudamed-quantra-20261210');
 const d=read('d-i-eudamed-sta-instruments-20261210');
 const s=read('d-i-eudamed-comparison-coverage-20261210','summary.json');
 const rows=[...a.devices,...b.rows.flatMap(g=>g.eu.map(r=>({...r,MF_SRN:b.manufacturer.srn,PRIMARY_DI:g.primaryDi}))),...c.eu,...d.rows.map(r=>r.eu)];
 const keys=rows.map(r=>JSON.stringify([r.MF_SRN,r.PRIMARY_DI,r.BASIC_UDI,r.VERSION_NUMBER]));
 assert.equal(keys.length,new Set(keys).size);
 assert.equal(s.sourceDate,a.extract.lastModifiedUtc.slice(0,10));
 assert.equal(s.totalSourceRows,a.extract.candidateRows);
 assert.equal(s.totalDisplayedRows,rows.length);
 assert.equal(s.totalNotDisplayedRows,s.totalSourceRows-s.totalDisplayedRows);
 const info=new Map(s.manufacturerRows.map(r=>[r.srn,r]));
 assert.equal(info.size,a.extract.manufacturerLabels.length);
 for(const m of a.extract.manufacturerLabels){
  const item=info.get(m.SRN);
  const selected=rows.filter(r=>r.MF_SRN===m.SRN);
  assert.equal(item.manufacturer,m.name);
  assert.equal(item.sourceRows,m.rows);
  assert.equal(item.displayedRows,selected.length);
  assert.equal(item.displayedPrimaryIds,new Set(selected.map(r=>r.PRIMARY_DI)).size);
  assert.equal(item.notDisplayedRows,item.sourceRows-item.displayedRows);
 }
 assert.equal(s.totalSourcePrimaryIds,s.manufacturerRows.reduce((n,x)=>n+x.sourcePrimaryIds,0));
 assert.equal(s.totalDisplayedPrimaryIds,s.manufacturerRows.reduce((n,x)=>n+x.displayedPrimaryIds,0));
 assert.equal(s.totalDisplayedRows-s.totalDisplayedPrimaryIds,8);
});
