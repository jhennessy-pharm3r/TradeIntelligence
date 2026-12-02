import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tfdaInstrumentEvidence,tfdaInstrumentMode} from '../src/tfda-instrument-evidence.ts';

const just=(file)=>JSON.parse(readFileSync(new URL('../lanes/d-j-tfda-instruments/'+file,import.meta.url)));
const receipt=just('receipt.json');
const runtime=just('runtime.json');
const route={page:'products',q:'',jurisdiction:'TW',record:''};

test('six exact TFDA licence IDs, dates, two projected locators each, and only approved fields',()=>{
  assert.equal(runtime.archiveSha256,'d15bca2326b94c937af84e4b9cbf4871e63fdde2e47323d1eee94d3c0059e502');
  assert.equal(runtime.sourceUrl,'https://data.fda.gov.tw/data/opendata/export/68/csv');
  assert.equal(runtime.datasetUrl,'https://data.gov.tw/en/datasets/9576');
  assert.equal(runtime.licenceUrl,'https://data.gov.tw/license');
  assert.deepEqual(Object.keys(runtime).sort(),[
    'archivePackagingDate','archiveSha256','attribution','datasetId','datasetTitle','datasetUrl','jurisdiction',
    'licenceUrl','member','publisher','records','retrievedOn','sourceUrl'
  ]);
  const rows=tfdaInstrumentEvidence(route).rows;
  assert.equal(rows.length,receipt.scope.selectedPermitKeys);
  assert.equal(rows.flatMap(row=>row.locators).length,receipt.scope.selectedSourceRows);
  assert.equal(rows.length,new Set(rows.map(r=>r.licenceIdAsFiled)).size);
  for(const row of rows) {
    assert.deepEqual(Object.keys(row).sort(), ['englishLabelAsFiled','issueDate','issueDateAsFiled','licenceIdAsFiled','locators','manufacturerAsFiled']);
    assert.equal(row.manufacturerAsFiled,'DIAGNOSTICA STAGO S.A.S.');
    assert.equal(row.issueDateAsFiled.replaceAll('/','-'),row.issueDate);
    assert.equal(row.locators.length,2);
    for(const l of row.locators) {
      assert(Number.isSafeInteger(l.logicalRecordIncludingHeader));
      assert(l.physicalLineAtEnd>=l.logicalRecordIncludingHeader);
    }
  }
});

test('Products jurisdiction, exact prefix identity, literal named search, and no alias/suffix equivalence',()=>{
  assert.equal(tfdaInstrumentMode({...route,jurisdiction:''}),'entry');
  assert.equal(tfdaInstrumentEvidence({...route,jurisdiction:''}),undefined);
  assert.equal(tfdaInstrumentMode({...route,jurisdiction:'US'}),'none');
  assert.equal(tfdaInstrumentMode({...route,record:'another-record'}),'none');
  assert.equal(tfdaInstrumentMode({...route,page:'evidence'}),'none');
  const rows=q=>tfdaInstrumentEvidence({...route,q}).rows;
  assert.equal(rows('STA Compact').length,2);
  assert.equal(rows('compact max 3').length,0);
  assert.equal(rows('024009').length,0);
  assert.equal(rows('衛部醫器輸壹字第024009號').length,0);
  const row=rows('衛署醫器輸字第024009號')[0];
  assert.equal(row.englishLabelAsFiled,'“Stago”STA Satellite');
  assert.deepEqual(row.locators,[
    {logicalRecordIncludingHeader:43211,physicalLineAtEnd:69739},
    {logicalRecordIncludingHeader:43212,physicalLineAtEnd:69740}]);
});
