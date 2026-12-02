import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const receipt=load('../lanes/d-j-br-anvisa/receipt.json');
const release=load('../public/data/release.json');
const p=receipt.projection;

test('Anvisa equipment receipt pins original CSV and field dictionary without unverified licence or runtime scope',()=>{
  assert.equal(receipt.jurisdiction,'BR');
  assert.equal(receipt.dataReuse.datasetSpecificLicenceVersionVerified,null);
  assert.equal(receipt.dataReuse.catalogueMetadataHttpStatus,401);
  assert.equal(Object.keys(receipt.sources).length,2);
  assert.deepEqual(Object.values(receipt.sources).map(x=>x.bytes),[27913658,596704]);
  for(const s of Object.values(receipt.sources)){
    assert.equal(new URL(s.url).origin,'https://dados.anvisa.gov.br');
    assert.match(s.sha256,/^[0-9a-f]{64}$/);
    assert.match(s.capturedAtUtc,/^2026-12-02T.*Z$/);
    assert.ok(!release.sources.some(r=>r.url===s.url));
  }
});

test('roles, exact Portuguese labels, registration grouping, dates and negative label controls stay separate',()=>{
  const subset=p.registrationSourceRows;
  assert.deepEqual(subset.map(r=>[r.registrationNumberAsShown,r.commercialLabelAsShown,r.registrationPublicationDate,r.physicalLineIncludingHeader]),[
    ['80102511327','FAMÍLIA STA COMPACT MAX','2014-11-03',63875],
    ['81457600063','STA R MAX','2025-01-27',77160],
    ['81457600070','FAMILIA STA COMPACT MAX®','2025-02-17',80144],
  ]);
  assert.ok(subset.every(r=>r.technicalLabelAsShown==='Instrumento para hemostasia'&&r.legalManufacturerAsShown==='DIAGNOSTICA STAGO S.A.S'&&r.legalManufacturerCountryAsShown==='FRANÇA'));
  assert.equal(new Set(subset.map(r=>r.registrationHolderAsShown)).size,2);
  assert.deepEqual(Object.keys(subset[0]),[
    'registrationNumberAsShown','physicalLineIncludingHeader','commercialLabelAsShown','technicalLabelAsShown',
    'registrationHolderAsShown','legalManufacturerAsShown','legalManufacturerCountryAsShown',
    'registrationPublicationDateAsShown','registrationPublicationDate',
  ]);
  assert.equal(p.snapshotRefreshField.isoLocalWithoutZone,'2026-11-30T19:00:00');
  assert.equal(p.snapshotRefreshField.timeZone,null);
  assert.deepEqual(Object.values(p.boundedScope),[3,3,0,0,2,1]);
  const f=p.fileCoverage;
  assert.equal(f.physicalDataLines,116958);
  assert.equal(f.structurallyParsedRows,116957);
  assert.equal(f.structurallyParsedRows+f.quarantinedPhysicalLines.length,f.physicalDataLines);
  assert.equal(f.excludedParsedRowsOutsideScope+subset.length,f.structurallyParsedRows);
  assert.equal(f.repeatedRegistrationNumbersInParsedRows,14525);
  assert.deepEqual(p.commercialLabelControls.map(c=>[c.literal,c.exactCaseInsensitiveRowsInParsedCommercialField]),[
    ['STA R MAX 3',0],['STA COMPACT MAX 3',0],
  ]);
});
