import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute,routeHref} from '../src/model.ts';
import {taiwanRuntime} from '../scripts/build-taiwan-licence-runtime.mjs';
import original from '../lanes/tw-stago-licence-tudid-20261208/source-projection.json' with {type:'json'};
import packed from '../src/tw-licence-runtime.json' with {type:'json'};
import {selectTaiwanLicenceCohort as find,taiwanFiledSupplyLabel,taiwanLicenceReceipt,taiwanStaREvolutionPermit} from '../src/taiwan-licence-cohort.ts';
import old from '../lanes/d-j-tfda-instruments/runtime.json' with {type:'json'};

test('Taiwan snapshot separates source rows, exact licences and licence–DI pairs',()=>{
 const all=find(''); const s=taiwanLicenceReceipt.summary;
 assert.equal(all.length,60);assert.equal(all.flatMap(g=>g.rows).length,119);
 assert.equal(all.flatMap(g=>g.devices).length,82);
 assert.equal(new Set(all.flatMap(g=>g.devices.map(x=>x.basicDi))).size,82);
 assert.equal(all.filter(g=>g.devices.length).length,44);
 assert.equal(all.filter(g=>!g.devices.length).length,16);
 assert.equal(all.filter(g=>g.rows.every(x=>x.cancellation)).length,s.cancelled);
 const archiveOverlap=all.filter(g=>old.records.some(r=>r.licenceIdAsFiled===g.licence));
 assert.equal(archiveOverlap.length,6);
 assert.equal(archiveOverlap.flatMap(g=>g.rows).length,12);
 assert.equal(archiveOverlap.flatMap(g=>g.devices).length,13);
});
test('Search distinguishes exact full licence, UDI/model and numeric suffix',()=>{
 for(const q of ['Taiwan snapshot 衛部醫器輸字第029598號','衛部醫器輸字第029598號','03607450006629','00662','QSD4951']){
  const g=find(q).find(x=>x.licence==='衛部醫器輸字第029598號');
  assert.ok(g,q);assert.deepEqual(g.rows.map(x=>x.ordinal),[66676,66677]);
  assert.equal(g.rows.every(x=>x.applicantBusinessId==='86940208'),true);
  assert.ok(g.devices.some(d=>d.model==='00662'&&d.basicDi==='03607450006629'&&d.ordinal===232103));
 }
 assert.deepEqual(find('029598'),[]);
 assert.deepEqual(find('衛部醫器輸壹字第024009號'),[]);
 assert.equal(find('Taiwan snapshot').length,60);
});

test('Taiwan snapshot view is scoped, shareable and does not rewrite the ordinary query',()=>{
 const start='#/products?q=00662&country=TW&tw-register=snapshot';
 assert.equal(routeHref(parseRoute(start)),start);
 assert.equal(parseRoute(start).q,'00662');
 for(const hash of [start.replace('TW','CA'),start+'&record=product-id',start+'&tw-register=snapshot',start.replace('/products','/trade')]){
  assert.equal(parseRoute(hash).twRegister,undefined);
 }
});

test('runtime projection excludes restricted supply keys and undisplayed regulator columns without changing the source audit',()=>{
 assert.equal(original.products.length,84);
 assert.deepEqual(packed,taiwanRuntime(original));
 const kept=new Set(packed.products.map(x=>x.ordinal));
 assert.deepEqual(original.products.filter(x=>!kept.has(x.ordinal)).map(x=>[x.model,x.ordinal]),[['00973',609143],['00975',609149]]);
 assert.equal(packed.registry.length,119);
 assert.equal(packed.registry.some(x=>Object.hasOwn(x,'specification')),false);
 assert.equal(find('00973').length,0);
 assert.equal(find('00975').length,0);
});

test('the STA-R Evolution parent licence distinguishes its six published supply identifiers',()=>{
 const [group]=find(taiwanStaREvolutionPermit);
 assert.equal(group.licence,taiwanStaREvolutionPermit);
 assert.equal(group.rows.length,2);
 assert.deepEqual(group.devices.map(taiwanFiledSupplyLabel),['STA Owren Koller','STA CaCl₂','STA Mini Reducer','STA Maxi Reducer','STA Microcups','STA Cuvettes']);
 assert.equal(taiwanFiledSupplyLabel({...group.devices[0],licence:'衛部醫器輸壹字第020967號'}),undefined);
 assert.equal(taiwanFiledSupplyLabel({...group.devices[0],basicDi:'13607450003670'}),undefined);
 assert.equal(find('00973').length,0);
 assert.equal(find('00975').length,0);
});
