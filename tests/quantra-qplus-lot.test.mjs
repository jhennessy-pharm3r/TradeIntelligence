import test from 'node:test';
import assert from 'node:assert/strict';
import {selectQplusLot,qplusLotRows,qplusLotRoute} from '../src/quantra-qplus-lot.ts';
import {evidenceJurisdictionOptions} from '../src/evidence-jurisdiction-options.ts';

const route=(q='3000000028',jurisdiction='',page='products',record='')=>({q,jurisdiction,page,record});
const ids=(r)=>selectQplusLot(r)?.map(x=>x.id)??[];
test('the exact lot and reference keep separate regulator records',()=>{
 assert.deepEqual(ids(route()),['2-10130','Vk_20210722_23']);
 assert.deepEqual(ids(route('  KT-0010  ','CH')),['Vk_20210722_23']);
 assert.deepEqual(ids(route('2-10130','JP','regulation')),['2-10130']);
 assert.deepEqual(ids(route('2-10130','CH')),[]);
 assert.deepEqual(ids(route('Vk_20210722_23','JP')),[]);
 assert.deepEqual(ids(route('3000000028','US')),[]);
 for(const query of ['300000002','QPlus','Quantra QPlus System','DEN180017','HemoSonics']) assert.deepEqual(ids(route(query)),[]);
 for(const p of ['trade','overview','evidence','organization','network']) assert.deepEqual(ids(route(undefined,'',p)),[]);
 assert.deepEqual(ids(route(undefined,'','products','other-source')),[]);
 assert.deepEqual(qplusLotRoute('JP'),route(undefined,'JP','regulation'));
});
test('only the Japanese record carries dispatch quantity',()=>{
 const [japan,swiss]=qplusLotRows;
 assert.equal(japan.dispatch.packs.reduce((a,p)=>a+p.boxes*p.unitsPerBox,0),64);
 assert.equal('dispatch' in swiss,false);
 assert.equal(new Set(qplusLotRows.flatMap(r=>r.sources).map(s=>s.sha256)).size,4);
});
test('both jurisdictions are supporting options only on the two readers',()=>{
 for(const p of ['products','regulation']){
  const result=evidenceJurisdictionOptions(['US'],p,'JP');
  assert.deepEqual(result.published,['US']);
  assert.deepEqual(result.supporting.filter(x=>['JP','CH'].includes(x)),['CH','JP']);
  assert.equal(result.retained,null);
 }
 assert.deepEqual(evidenceJurisdictionOptions(['US'],'evidence','').supporting,[]);
});
