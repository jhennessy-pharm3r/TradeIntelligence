import assert from 'node:assert/strict';
import {test} from 'node:test';
import {selectSpainCoagulation as select,spainCoagulation as records} from '../src/organization-procurement/spain-coagulation.ts';
import {evidenceJurisdictionOptions} from '../src/evidence-jurisdiction-options.ts';
const route=(q='',jurisdiction='',page='organization',record='')=>({page,q,jurisdiction,record});
test('Spanish source navigation is exact, country-scoped and stays out of Product 360',()=>{
  assert.deepEqual(select(route('','ES')),records);
  assert.deepEqual(select(route()),[]);
  for(const q of ['11/26','A/SUM-044924/2025L07','B86141009','ARANDA DE DUERO','4610018054','CONTPASARA5832025L1DSXO','Ontinyent','422/2025.LOTE 4','Requena']){
    assert.equal(select(route(q,'ES')).length,q==='B86141009'?4:1);
    assert.deepEqual(select(route(q,'CZ')),[]);
    assert.deepEqual(select(route(q,'ES','products')),[]);
    assert.deepEqual(select(route(q,'ES','organization','finding-id')),[]);
  }
  for(const q of ['11','L07','2023000043','sthemO 301','STA Compact Max'])assert.deepEqual(select(route(q,'ES')),[]);
  assert.ok(evidenceJurisdictionOptions([], 'organization','ES').supporting.includes('ES'));
  assert.ok(!evidenceJurisdictionOptions(['ES'], 'organization','ES').supporting.includes('ES'));
  // Spain is now offered in Product 360 by the separate exact Pallars reader.
  // The Madrid/Aranda rows above remain Organization-only.
  assert.ok(evidenceJurisdictionOptions([], 'products','ES').supporting.includes('ES'));
  assert.ok(!evidenceJurisdictionOptions(['ES'], 'products','ES').supporting.includes('ES'));
  assert.ok(!evidenceJurisdictionOptions([], 'regulation','ES').supporting.includes('ES'));
});
test('Spain retains separately sourced award/rental values and does not foster duplicate case counts',()=>{
  const [m,a]=records;
  assert.equal(m.lot,8);
  assert.ok(m.contract.endsWith('L07'));
  assert.equal(m.extension.portalNetCents-m.extension.netCents,1);
  assert.equal(m.extension.grossCents,m.grossCents);
  assert.equal(a.lot,5);
  assert.equal(a.supplyNetCents+a.rentalNetCents,a.netCents);
  assert.equal(a.regionalGrossCents-a.grossCents,313);
  assert.equal(a.end,'2029-02-28');
  for(const row of records)for(const s of row.sources)assert.equal(new URL(s.href).protocol,'https:');
});

test('Ontinyent is one lot with distinct planned and effective dates',()=>{
  const [row]=select(route('CONTPASARA5832025L1DSXO','ES'));
  assert.equal(row.key,'ontinyent-stago-coagulation');
  assert.equal(row.lot,1);
  assert.equal(row.netCents,26030880);
  assert.equal(row.grossCents-row.netCents,5466485);
  assert.deepEqual([row.planned.award,row.signed,row.planned.effective,row.planned.signedStart,row.planned.noticeStart],
    ['2025-06-11','2025-07-08','2025-08-01','2025-09-01','2025-10-01']);
  assert.equal(Object.hasOwn(row.planned,'actualStart'),false);
  assert.equal(new Set(row.sources.map(s=>new URL(s.href).search)).size,3);
  assert.deepEqual(select(route('LOTE 2 Velocidad de sedimentación globular','ES')),[]);
});

test('Requena is one signed hemostasis lot, with a term but no inferred end date',()=>{
  for(const q of ['422/2025.LOTE 4','422/2025. LOTE 4','P.A. 422/2025 LOTE 4']){
    const [row]=select(route(q,'ES'));
    assert.equal(row.key,'requena-stago-hemostasis');
    assert.equal(row.lot,4);
    assert.equal(row.netCents,22188000);
    assert.equal(row.grossCents-row.netCents,4659480);
    assert.equal(row.termFromFormalization.months,48);
    assert.equal(row.signed,row.termFromFormalization.effective);
    assert.equal(Object.hasOwn(row,'end'),false);
    assert.equal(new Set(row.sources.map(x=>new URL(x.href).search)).size,3);
  }
  assert.deepEqual(select(route('422/2025. LOTE 5','ES')),[]);
});
