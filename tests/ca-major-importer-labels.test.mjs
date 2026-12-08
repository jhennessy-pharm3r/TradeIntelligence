import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildImporterLabels} from '../scripts/build-ca-major-importer-labels.mjs';
const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const cells=read('src/ca-major-importer-view.json');
const output=read('src/ca-major-importer-labels.json');
const evidence=path=>read('lanes/g-ca-major-importer-descriptions/'+path);
const receipt=evidence('receipt.json'),pins=evidence('pins.json');
test('matches labels only by exact annual category and original digits',()=>{
 assert.deepEqual(output,buildImporterLabels(receipt,pins,cells));
 const labels=output.flatMap(([year,width,,,,rows])=>rows.map(([code,label,loc])=>[year,width,code,label,loc]));
 assert.equal(labels.filter(x=>x[3]!==null).length,98);
 assert.deepEqual(labels.filter(x=>x[3]===null).map(x=>x.slice(0,3)),[[2020,10,'9027800090'],[2021,10,'9027800090'],[2023,6,'382219']]);
 const wrong=structuredClone(receipt);
 wrong.find(d=>d.year===2023&&d.width===6).labels.push({code:'9027800090',filedEnglishDescription:'A different tariff',originalRow:1});
 assert.throws(()=>buildImporterLabels(wrong,pins,cells),/ineligible or duplicate label/);
});
