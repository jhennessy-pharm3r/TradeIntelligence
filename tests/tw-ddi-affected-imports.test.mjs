import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {selectTwDdiAffectedImports as select,twDdiPermitCompanion as permit} from '../src/tw-ddi-affected-imports.ts';
const route=(page='trade',q='',jurisdiction='TW',record='')=>({page,q,jurisdiction,record});
test('Taiwan FDA 00662 observations share an identifier but never a count or action',()=>{
 const a=select(route());
 assert.deepEqual(a.rows.map(x=>[x.notice,x.units,x.lots,x.action]),[
   ['49657',373,['271330','271410'],'Removal notice'],
   ['50785',600,['272742','273230'],'Information update']
 ]);
 for(const page of ['products','trade','regulation']){
   assert.deepEqual(select(route(page,'03607450006629')).rows,a.rows);
   assert.deepEqual(select(route(page,'Taiwan notice 50785')).rows,[a.rows[1]]);
   assert.deepEqual(select(route(page,'271330')).rows,[a.rows[0]]);
   assert.equal(select(route(page,'00662','ES')),undefined);
   assert.equal(select(route(page,'00662','TW','other')),undefined);
 }
 for(const r of [route('organization','00662'),route('trade','0066'),route('trade','971330')]) assert.equal(select(r),undefined);
 assert.equal(select(route('trade','','')).kind,'entry');
});

test('runtime permit and affected observations match the two separately checked sources',async()=>{
 const root='../lanes/';
 const data=JSON.parse(await readFile(new URL(root+'tw-stago-licence-tudid-20261208/source-projection.json',import.meta.url),'utf8'));
 const audit=JSON.parse(await readFile(new URL(root+'tw-ddi-plus-import-notices-20261208/receipt.json',import.meta.url),'utf8'));
 const regs=data.registry.filter(r=>r.licence===permit.licenceAsFiled);
 assert.deepEqual(regs.map(r=>[r.ordinal,r.qsd,r.applicant,r.applicantBusinessId]),permit.addresses.map(a=>[a.row,a.qsd??'',permit.applicant,permit.applicantBusinessId]));
 const key=data.products.filter(r=>r.basicDi===audit.udi_di);
 assert.deepEqual(key.map(r=>[r.licence,r.ordinal,r.model]),[[permit.licenceAsFiled,permit.basicDiOrdinal,audit.product_ref]]);
 assert.deepEqual(select(route()).rows.map(r=>[r.notice,r.units,r.lots]),audit.sources.filter(r=>r.notice).map(r=>[r.notice,r.affected_units_imported_total,r.lots]));
});
