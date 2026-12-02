import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {frSireneEvidence,frSireneEvidenceMode} from '../src/fr-sirene-establishments.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';

const load=path=>readFileSync(new URL(path,import.meta.url));
const sourceBytes=load('../lanes/c-b-i-fr-sirene/receipt.json');
const receipt=JSON.parse(sourceBytes);
const runtime=JSON.parse(load('../lanes/c-b-i-fr-sirene-reader/runtime.json'));
const release=validateRelease(JSON.parse(load('../public/data/release.json')));
const route=parseRoute('#/organization?country=FR');

test('support projects exact #92 private-field-free selected register facts and provenance only',()=>{
  assert.equal(createHash('sha256').update(sourceBytes).digest('hex'),'0811c29d9980fb21f21714ed8b5bae73cc421e8943418dea9e497f72fa57a3f3');
  const {publisher,registryProducer,source,sireneDataLicence,sireneDataset,nafEditionReference,
    downloadStartedUtc,captures}=receipt.provenance;
  assert.deepEqual(runtime,{
    legalUnit:receipt.legalUnit,establishments:receipt.establishments,
    naf2025EditionFrom:receipt.classificationVintages[1].editionAppliesFrom,
    sources:{publisher,registryProducer,source,sireneDataLicence,sireneDataset,nafEditionReference,downloadStartedUtc,captures},
  });
  const p=frSireneEvidence(route);
  assert.equal(p.unitSource.queryKey,p.legalUnit.siren);
  assert.deepEqual(p.rows.map(({row,source})=>[row.nic,row.siret,source.queryKey]),[
    ['00094','30515140900094','30515140900094'],['00128','30515140900128','30515140900128'],
    ['00144','30515140900144','30515140900144'],
    ['00136','30515140900136','30515140900136'],['00086','30515140900086','30515140900086'],
  ]);
  assert.doesNotMatch(JSON.stringify(runtime),/AVENUE|adresse|1900-01-01|dirigeants|latitude|longitude|FEI|capture.*time.*zone/);
  for(const source of runtime.sources.captures){
    assert.ok(!release.sources.some(x=>x.url===source.url||x.url===source.indexedAuditPage));
  }
});

test('literal scoped filters keep the legal unit separate; no FEI, address, site or partner join',()=>{
  for(const wrong of [{page:'evidence'},{page:'trade'},{page:'partners'},{record:'stago-gennevilliers-site'},
    {record:'30515140900094'},{jurisdiction:'PK'},{jurisdiction:'US'}]){
    assert.equal(frSireneEvidenceMode({...route,...wrong}),'none');
    assert.equal(frSireneEvidence({...route,...wrong}),undefined);
  }
  assert.equal(frSireneEvidenceMode({...route,jurisdiction:''}),'entry');
  assert.equal(frSireneEvidence({...route,jurisdiction:''}),undefined);
  for(const [q,expected] of [[' GENNEVILLIERS ',2],['taverny',1],['30515140900128',1],['82.10Y',1],
    ['2006-01-01',1],['305151409',5],['Diagnostica Stago',5],['2245451',0],['125 avenue',0],['FDA',0]]){
    assert.equal(frSireneEvidence({...route,q})?.rows.length,expected,q);
  }
  for(const q of ['305151409','30515140900128','2006-01-01','82.10Y']){
    const canonical=parseRoute('#/evidence?q='+q+'&country=FR');
    assert.deepEqual(selectClaims(release,canonical),[]);
    assert.deepEqual(evidenceExportRows(release,canonical),[]);
  }
});


test('the two #131 records match exact administrative fields without inheriting NAF, FEI, address or licence status',()=>{
  const raw=load('../lanes/c-i-fr-sirene-seat-secondary/receipt.json');
  assert.equal(createHash('sha256').update(raw).digest('hex'),'7cc423151ef9d740760e8a5ee2654a35b1ad98b256f33bcaf0bcfdfc59aca978');
  const packet=JSON.parse(raw);
  const extra=frSireneEvidence(route).rows.slice(3);
  assert.deepEqual(extra,packet.records.map(({observation:o,source:s})=>({row:{
    siret:o.siret,nic:o.nic,siren:o.siren,legalNameAsFiled:o.legalNameAsFiled,registryType:o.registryType,
    registryMunicipalityLabel:o.registryMunicipalityAsFiled,registryCreationDate:o.registryCreationDate,
  },source:{queryKey:o.siret,url:s.url,sourceLocator:s.locator,sha256:s.sha256,bytes:s.bytes,capturedOnUtc:packet.capturedOnUtc}})));
  assert.deepEqual(extra.map(({row})=>[row.registryType,row.registryCreationDate]),
    [['registered_seat','2014-04-14'],['secondary_establishment','2003-12-01']]);
  for(const [q,keys] of [
    ['registered seat',['00136']],['ASNIERES-SUR-SEINE',['00136']],['2014-04-14',['00136']],
    ["SAINT-OUEN-L'AUMONE",['00086']],['2003-12-01',['00086']],['30515140900086',['00086']],
    ['secondary establishment',['00094','00128','00144','00086']],['72.19Z',['00144']],
    ['3002806856',[]],['3009022753',[]],['active',[]],['opened',[]],['THÉRÉSA',[]],
  ])assert.deepEqual(frSireneEvidence({...route,q}).rows.map(x=>x.row.nic),keys,q);
  for(const {row,source} of extra){
    assert.ok(!release.sources.some(x=>x.url===source.url));
    const canonical={...route,q:row.siret,page:'evidence'};
    assert.deepEqual(selectClaims(release,canonical),[]);
    assert.deepEqual(evidenceExportRows(release,canonical),[]);
  }
});
