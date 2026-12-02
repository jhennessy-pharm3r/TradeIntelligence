import {test} from 'node:test';
import {deepStrictEqual as equal,strictEqual} from 'node:assert';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {cimtAnnualRows,cimtEquipmentContextScope,cimtEquipmentData,cimtMonthlyRows} from '../src/analytics/cimt-equipment-context.ts';

const path=new URL('../lanes/k-i-ca-cimt-bilateral-equipment/receipt.json',import.meta.url);
const original=readFileSync(path);
const receipt=JSON.parse(original);
test('CIMT runtime is an exact field-limited projection of the reviewed source receipt',()=>{
  strictEqual(createHash('sha256').update(original).digest('hex'),cimtEquipmentData.snapshot.sourceSha256);
  equal(cimtEquipmentData.months,receipt.months.map(({month,reportedOrigin,productCode,valueCad})=>({month,reportedOrigin,productCode,valueCad})));
  equal(cimtEquipmentData.years,receipt.years);
  for (const archive of cimtEquipmentData.archives){
    const expected=receipt.sourceArchives.find(a=>a.referenceYear===archive.referenceYear);
    strictEqual(archive.href,expected.originalUrl);
    strictEqual(archive.sha256,expected.sha256);
    equal(archive.members,expected.members.slice(0,2).map(({path,sha256})=>({path,sha256})));
  }
  for(const forbidden of ['allSourceRows','reportedClearanceRows','crc32','matchingClearanceCells','srcAddress'])
    strictEqual(JSON.stringify(cimtEquipmentData).includes(forbidden),false);
});
test('CIMT unknowns stay null in their exact period and complete national sums do not use them',()=>{
  strictEqual(cimtMonthlyRows.length,96);
  strictEqual(new Set(cimtMonthlyRows.map(r=>r.id)).size,96);
  strictEqual(cimtAnnualRows.length,8);
  strictEqual(new Set(cimtAnnualRows.map(r=>r.id)).size,8);
  equal(cimtMonthlyRows.filter(row=>row.cells.value_cad===null).map(row=>[row.id,row.cells.availability]),
    [['cimt-2024-11-FR-901811','Unknown']]);
  equal(cimtAnnualRows.filter(row=>row.cells.value_cad===null).map(row=>[row.id,row.cells.months_observed]),
    [['cimt-2024-FR-901811',11]]);
  for(const annual of cimtAnnualRows){
    const cells=cimtMonthlyRows.filter(m=>m.cells.year===annual.cells.year&&m.cells.origin===annual.cells.origin&&m.cells.equipment===annual.cells.equipment);
    strictEqual(cells.length,12);
    strictEqual(annual.cells.value_cad,cells.some(m=>m.cells.value_cad===null)?null:cells.reduce((sum,m)=>sum+m.cells.value_cad,0));
  }
  strictEqual([...cimtMonthlyRows,...cimtAnnualRows].some(row=>row.detail),false);
});
test('CIMT aggregate earns no meaning from global geography, evidence filters or selected findings',()=>{
  const base={page:'trade',q:'',jurisdiction:null,record:''};
  equal([{}, {geo:'FR'},{q:'stago'},{jurisdiction:'CA'},{record:'some-fda-refusal'},{page:'evidence'}]
    .map(route=>cimtEquipmentContextScope({...base,...route})),
    ['visible','visible','search-active','jurisdiction-selected','finding-selected','other-page']);
});
