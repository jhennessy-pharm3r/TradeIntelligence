import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {parseRoute,validateRelease} from '../src/model.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {utHealthOrderView} from '../src/uthealth-stago-po.ts';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const receipt=load('../lanes/d-h-i-uthealth-stago-po/receipt.json');
const runtime=load('../lanes/d-h-i-uthealth-stago-po-reader/runtime.json');
const release=validateRelease(load('../public/data/release.json'));
const view=hash=>utHealthOrderView(parseRoute('#/'+hash));

test('browser scope uses only #89 January order facts and the checked register URL/hash',()=>{
  const p=receipt.projection.procurement;
  const s=receipt.sources[p.sourceLocator.source];
  assert.deepEqual(runtime,{
    buyerAsPrinted:p.buyerAsPrinted,supplierAsPrinted:p.supplierAsPrinted,
    equipmentDescriptorAsPrinted:p.equipmentDescriptorAsPrinted,evidenceJurisdiction:p.evidenceJurisdiction,
    reportMonth:p.reportMonth,approvedOn:p.approvedOn,poNumberAsPrinted:p.poNumberAsPrinted,
    lineNumber:p.lineNumber,orderedQuantity:p.orderedQuantity,unitAsPrinted:p.unitAsPrinted,
    excludedNonEquipmentLines:p.excludedNonEquipmentLines,
    source:{url:s.url,sha256:s.sha256,physicalPage:p.sourceLocator.physicalPage,retrievedOnUtc:receipt.retrievedOnUtc},
  });
  assert.ok(!Object.hasOwn(runtime,'periodContextOnly'));
  assert.deepEqual(view('products'),{mode:'entry',jurisdiction:'US'});
  assert.deepEqual(view('products?country=US'),{mode:'scoped',jurisdiction:'US',order:runtime});
});

test('reader navigates by the exact order fields only, not inferred model, SKU, DI or authority',()=>{
  for(const q of ['0001360170','PO 0001360170','STA-R Max3','diagnostica stago inc',
    'Health Science Center at San Antonio','2024-01-11','2024-01']){
    assert.deepEqual(view('products?q='+encodeURIComponent(q)),{mode:'entry',jurisdiction:'US'});
    assert.deepEqual(view('products?country=US&q='+encodeURIComponent(q)).order,runtime);
  }
  for(const q of ['1360172','03607450590265','59026','58990','K212183','University of Texas at San Antonio',
    'University of Texas Health Science Center at Houston','2025-09-01','Instrument Freight Cost']){
    assert.equal(view('products?q='+encodeURIComponent(q)),undefined);
    assert.equal(view('products?country=US&q='+encodeURIComponent(q)).order,undefined);
  }
  assert.equal(view('products?q=0001360170&country=CA'),undefined);
  assert.equal(view('products?q=0001360170&country=BR'),undefined);
  assert.equal(view('products?q=0001360170&country=US&record=gudid-03607450590265'),undefined);
  for(const page of ['trade','regulation','organization','partners','evidence','overview'])
    assert.equal(view(page+'?country=US&q=0001360170'),undefined);
});

test('support never becomes a canonical role, export row, source or related finding',()=>{
  assert.ok(!release.sources.some(s=>s.url===runtime.source.url||s.sha256===runtime.source.sha256));
  assert.ok(!release.claims.some(c=>c.originalId===runtime.poNumberAsPrinted||
    c.roleProfile?.counterparty===runtime.buyerAsPrinted));
  assert.deepEqual(evidenceExportRows(release,parseRoute('#/evidence?q=0001360170&country=US')),[]);
});
