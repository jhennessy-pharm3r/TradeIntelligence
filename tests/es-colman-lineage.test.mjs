import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {madridColmanEntries,madridColmanSheet,selectMadridColman as find} from '../src/es-colman-lineage.ts';
import source from '../lanes/es-colman-lineage-20261208/receipt.json' with {type:'json'};

test('Madrid historical lineage is one sheet and three literal notices without taking Barcelona ownership',()=>{
 const actual=source.sources.flatMap(s=>s.notices.map(n=>({...n,href:s.url+'#page='+n.pdf_page}))).filter(n=>[1,2,4].includes(n.entry));
 assert.deepEqual(madridColmanEntries.map(x=>[x.id,x.entry,x.page,x.printed,x.href]),actual.map(n=>[String(n.number),n.entry,n.pdf_page,n.printed_page,n.href]));
 assert.ok(actual.every(x=>x.sheet===madridColmanSheet));
 assert.ok(madridColmanEntries.every(x=>x.recorded!==x.published));
 assert.deepEqual(find(parseRoute('#/organization?country=ES&q=181067')).map(x=>x.id),['181067']);
 assert.equal(find(parseRoute('#/organization?country=ES&q=H+M+514067')).length,3);
 for(const hash of ['#/organization?country=ES&q=181068','#/organization?country=ES&q=H+B+414823','#/organization?country=FR&q=181067','#/products?country=ES&q=181067']){
  assert.equal(find(parseRoute(hash)).length,0);
 }
});
