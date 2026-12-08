import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const json = p => JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const r=json('../lanes/d-e-tcoag-z04050-compatibility/receipt.json');

test('one existing accessory order code is separately listed for three analyzers',()=>{
  const base=json('../docs/audits/tcoag-catalogue-editions-crosswalk-2026-12-04.json');
  const matches=base.groups.filter(group=>group.key===r.existingOrderCodeKey);
  assert.equal(matches.length,1);
  assert.equal(matches[0].ref,'Z04050');
  assert.equal(r.existingOrderCodeKey,'Tcoag-publisher-order-code|Z04050');
  assert.equal(r.publisherPackCount,100);
  assert.deepEqual(r.instrumentEvidence.map(x=>x.instrument),['Destiny Plus','Destiny Max','DT 100']);
  assert.equal(new Set(r.instrumentEvidence.map(x=>x.sha256)).size,3);
  for(const w of r.instrumentEvidence){
    assert.equal(new URL(w.url).hostname,'www.tcoag.com');
    assert.match(w.sha256,/^[0-9a-f]{64}$/);
    assert.ok(w.bytes>0 && w.locator.includes('Z04050'));
  }
  const originals=json('../docs/audits/tcoag-catalogue-original-receipt-2026-12-04.json');
  const es=originals.sources.find(source=>source.edition==='es-2024');
  assert.ok(es);
  assert.equal(es.sha256,r.catalogueCorroboration.sha256);
  assert.equal(es.bytes,r.catalogueCorroboration.bytes);
  assert.equal(es.url,r.catalogueCorroboration.url.split('#')[0]);
  assert.deepEqual([r.catalogueCorroboration.onlyInstrument,r.catalogueCorroboration.physicalPdfPage,r.catalogueCorroboration.printedPage],['DT 100',25,23]);
});

test('bounded lookup does not add registry, procurement, or app entries',()=>{
  assert.deepEqual(r.exactOpenFdaUdi.filters.map(x=>[x.field,x.value,x.http,x.error]),[['catalog_number','Z04050',404,'NOT_FOUND'],['version_or_model_number','Z04050',404,'NOT_FOUND']]);
  assert.deepEqual(r.exactOpenFdaUdi.positiveControl,{field:'version_or_model_number',value:'H01000P',http:200,count:1});
  assert.deepEqual(r.scope,{uniqueExistingAccessory:1,manufacturerListedInstrumentRelationships:3,canonicalRecordsAdded:0,runtimeRecordsAdded:0,regulatoryAuthorizationsAdded:0,procurementOrShipmentRowsAdded:0});
});
