import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {evidenceExportCsv,evidenceExportJson,evidenceExportRows} from '../src/evidence-export.ts';
import {frSireneEvidence,frSireneEvidenceMode} from '../src/fr-sirene-establishments.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';

const load=path=>readFileSync(new URL(path,import.meta.url));
const sourceBytes=load('../lanes/c-b-i-fr-sirene/receipt.json');
const receipt=JSON.parse(sourceBytes);
const runtime=JSON.parse(load('../lanes/c-b-i-fr-sirene-reader/runtime.json'));
const denominator=JSON.parse(load('../lanes/c02-fr-sirene-denominator/receipt.json'));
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
  assert.deepEqual(p.rows.filter(({row})=>row.activityCode).map(({row,source})=>[row.nic,row.siret,source.queryKey]),[
    ['00094','30515140900094','30515140900094'],['00128','30515140900128','30515140900128'],
    ['00144','30515140900144','30515140900144'],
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
  for(const [q,expected] of [[' GENNEVILLIERS ',7],['taverny',2],['30515140900128',1],['82.10Y',1],
    ['2006-01-01',1],['305151409',13],['Diagnostica Stago',13],['2245451',0],['125 avenue',0],['FDA',0]]){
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
  const all=frSireneEvidence(route).rows;
  const extra=packet.records.map(({observation})=>{
    const {row,source}=all.find(r=>r.row.siret===observation.siret);
    return {row,source};
  });
  assert.deepEqual(extra,packet.records.map(({observation:o,source:s})=>({row:{
    siret:o.siret,nic:o.nic,siren:o.siren,legalNameAsFiled:o.legalNameAsFiled,registryType:o.registryType,
    registryMunicipalityLabel:o.registryMunicipalityAsFiled,registryCreationDate:o.registryCreationDate,
  },source:{queryKey:o.siret,url:s.url,sourceLocator:s.locator,sha256:s.sha256,bytes:s.bytes,capturedOnUtc:packet.capturedOnUtc}})));
  assert.deepEqual(extra.map(({row})=>[row.registryType,row.registryCreationDate]),
    [['registered_seat','2014-04-14'],['secondary_establishment','2003-12-01']]);
  for(const [q,keys] of [
    ['registered seat',['00136']],['ASNIERES-SUR-SEINE',['00045','00136']],['2014-04-14',['00045','00136']],
    ["SAINT-OUEN-L'AUMONE",['00086']],['2003-12-01',['00086']],['30515140900086',['00086']],
    ['secondary establishment',all.filter(x=>x.row.registryType==='secondary_establishment').map(x=>x.row.nic)],['72.19Z',['00144']],
    ['3002806856',[]],['3009022753',[]],['active',[]],['opened',[]],['THÉRÉSA',[]],
  ])assert.deepEqual(frSireneEvidence({...route,q}).rows.map(x=>x.row.nic),keys,q);
  for(const {row,source} of extra){
    assert.ok(!release.sources.some(x=>x.url===source.url));
    const canonical={...route,q:row.siret,page:'evidence'};
    assert.deepEqual(selectClaims(release,canonical),[]);
    assert.deepEqual(evidenceExportRows(release,canonical),[]);
  }
});

test('denominator deduplicates all administrative keys and preserves date types and canonical exclusions',()=>{
  const updated=frSireneEvidence(route);
  const {rows,totals}=updated;
  assert.equal(new Set(rows.map(x=>x.row.siret)).size,13);
  assert.deepEqual([totals.total,totals.open,totals.closed,totals.asOf],[13,9,4,'2026-12-03']);
  assert.deepEqual(totals.legalUnitSourceFields,denominator.legalUnitSourceFields);
  assert.equal(totals.source.queryKey,'305151409');
  assert.equal(rows.filter(x=>x.snapshot.state==='F').length,4);
  assert.deepEqual(rows.map(({row,snapshot})=>[row.siret,row.registryCreationDate,snapshot.state,snapshot.closureDate]),
    denominator.establishments.map(x=>[x.registrySiret,x.creationDateField,x.administrativeStateField,x.closureDateField]));
  for(const record of denominator.establishments){
    const own=frSireneEvidence({...route,q:record.registrySiret});
    assert.deepEqual(own.rows.map(x=>x.row.siret),[record.registrySiret]);
    assert.equal(own.totals.total,13);
    const exact=own.rows[0];
    const pin=denominator.originals.find(x=>x.requestKey===record.registrySiret);
    assert.equal(exact.snapshot.source.sha256,pin.sha256);
    assert.equal(exact.snapshot.source.sourceLocator,'/results/0/matching_etablissements/0');
    assert.deepEqual(Object.keys(exact.snapshot),['state','closureDate','source']);
    if(record.coverageDisposition==='new-exact-key'){
      assert.equal(exact.row.activityCode,undefined);
      assert.deepEqual(evidenceExportRows(release,{...route,q:record.registrySiret,page:'evidence'}),[]);
      assert.deepEqual(selectClaims(release,{...route,q:record.registrySiret}),[]);
    }
  }
  for(const q of ['30515140900028','30457843800029','3002806856','2025-12-06T07:27:22'])
    assert.equal(frSireneEvidence({...route,q}).rows.length,0,q);
});

test('the BIOCYTEX reader uses only the allowlisted registry projection and never contributes a canonical or geographic claim',async()=>{
  const projection=JSON.parse(load('../src/fr-sirene-biocytex.runtime.json'));
  const packet=JSON.parse(load('../lanes/c02-biocytex-sirene-denominator/receipt.json'));
  const {frSireneReaderEvidence,frSireneAdditionalLegalUnits}=await import('../src/fr-sirene-establishments.ts');
  const {schemaVersion,capturedOnUtc,dataset,apiAccessTerms,legalUnit,establishmentUpdateTimestampFromMatchingRecords}=packet;
  assert.deepEqual(projection,{schemaVersion,capturedOnUtc,dataset,apiAccessTerms,legalUnit,establishmentUpdateTimestampFromMatchingRecords,
    establishments:packet.establishments.map(({siret,registryRole,registryCreationDate,administrativeState,registryClosureDate})=>
      ({siret,registryRole,registryCreationDate,administrativeState,registryClosureDate})),
    originals:packet.originals.map(({requestKey,locator,sha256,bytes})=>({requestKey,locator,sha256,bytes})),
  });
  assert.deepEqual(frSireneAdditionalLegalUnits,[
    {siren:'347897985',legalName:'BIOCYTEX'},{siren:'304578438',legalName:'AGRO BIO'},
    {siren:'841025711',legalName:'STAGO BIOCARE'},{siren:'808514277',legalName:'HOLDING GROUPE DIAGNOSTIC'},
  ]);
  assert.doesNotMatch(JSON.stringify(projection),/registeredMunicipality|ALLAUCH|MARSEILLE|search\?q=/);
  const all=frSireneReaderEvidence({...route,q:legalUnit.siren});
  assert.deepEqual([all.totals.total,all.totals.open,all.totals.closed],[3,1,2]);
  assert.deepEqual(all.rows.map(x=>x.row.siret),packet.establishments.map(x=>x.siret));
  assert.equal(frSireneReaderEvidence({...route,q:' BIOCYTEX '}).legalUnit.siren,legalUnit.siren);
  for(const {siret,administrativeState,registryClosureDate} of packet.establishments){
    const q={...route,q:siret};
    const own=frSireneReaderEvidence(q);
    assert.equal(own.rows.length,1);
    assert.equal(own.rows[0].row.siret,siret);
    assert.equal(own.rows[0].snapshot.state,administrativeState);
    assert.equal(own.rows[0].snapshot.closureDate,registryClosureDate);
    assert.equal(own.rows[0].row.registryMunicipalityLabel,'');
    assert.equal(own.rows[0].source.url,undefined);
    assert.deepEqual(selectClaims(release,q),[]);
    assert.deepEqual(evidenceExportRows(release,q),[]);
    assert.equal(frSireneEvidence(q).rows.length,0);
  }
  for(const other of [{page:'trade'},{page:'evidence'},{jurisdiction:'US'},{jurisdiction:''},{record:'34789798500029'}])
    assert.equal(frSireneReaderEvidence({...route,q:'34789798500029',...other}),undefined);
  assert.equal(frSireneReaderEvidence({...route,q:'34789798500028'}).rows.length,0);
  for(const q of ['', 'BIOCYTE', 'ALLAUCH', '1992-07-15', '34789798', '3478979850002', '30515140900078']){
    const other=frSireneReaderEvidence({...route,q});
    assert.equal(other.legalUnit.siren,'305151409');
    assert.ok(other.rows.every(r=>r.row.siren==='305151409'));
  }
});

test('AGRO BIO adds only the two exact administrative identities and no published or map records',async()=>{
  const projection=JSON.parse(load('../src/fr-sirene-agrobio.runtime.json'));
  const packet=JSON.parse(load('../lanes/c02-agrobio-sirene-denominator/receipt.json'));
  const {frSireneReaderEvidence}=await import('../src/fr-sirene-establishments.ts');
  const {frBanAtlasRows}=await import('../src/atlas/fr-ban-address-atlas.ts');
  const {mdallReleaseWithSameCompanyWitness}=await import('../src/mapped-business-address.ts');
  const {schemaVersion,capturedOnUtc,dataset,apiAccessTerms,legalUnit:u,establishmentUpdateTimestampFromMatchingRecords}=packet;
  const legalUnit={siren:u.siren,name:u.legalName,registryEstablishments:u.registryEstablishments,
    administrativelyOpen:u.administrativelyOpen,administrativelyClosed:u.administrativelyClosed,
    opposition_diffusion_commerciale:u.opposition_diffusion_commerciale,updateFieldsAsSupplied:u.updateFieldsAsSupplied};
  assert.deepEqual(projection,{schemaVersion,capturedOnUtc,dataset,apiAccessTerms,legalUnit,establishmentUpdateTimestampFromMatchingRecords,
    establishments:packet.establishments.map(({siret,registryRole,registryCreationDate,administrativeState,registryClosureDate})=>
      ({siret,registryRole,registryCreationDate,administrativeState,registryClosureDate})),
    originals:packet.originals.map(({requestKey,locator,sha256,bytes})=>({requestKey,locator,sha256,bytes})),
  });
  assert.doesNotMatch(JSON.stringify(projection),/municipality|villeny|aubin|address|search\?q=/i);
  const all=frSireneReaderEvidence({...route,q:legalUnit.siren});
  assert.deepEqual([all.totals.total,all.totals.open,all.totals.closed],[2,1,1]);
  assert.deepEqual(all.rows.map(x=>x.row.siret),['30457843800018','30457843800026']);
  assert.equal(frSireneReaderEvidence({...route,q:' AGRO BIO '}).legalUnit.siren,'304578438');
  for(const {siret,administrativeState,registryClosureDate} of packet.establishments){
    const q={...route,q:siret};
    const matched=frSireneReaderEvidence(q);
    assert.equal(matched.rows.length,1);
    assert.equal(matched.rows[0].row.siret,siret);
    assert.equal(matched.rows[0].snapshot.state,administrativeState);
    assert.equal(matched.rows[0].snapshot.closureDate,registryClosureDate);
    assert.equal(matched.rows[0].row.registryMunicipalityLabel,'');
    assert.equal(matched.rows[0].source.url,undefined);
    assert.deepEqual(selectClaims(release,q),[]);
    assert.deepEqual(evidenceExportRows(release,{...q,page:'evidence'}),[]);
    assert.deepEqual(frBanAtlasRows(q,mdallReleaseWithSameCompanyWitness),[]);
    assert.equal(frSireneEvidence(q).rows.length,0);
  }
  for(const negative of ['30457843800019','3045784380002','STAGO-019','VILLENY','2021-01-08','AGRO']){
    assert.equal(frSireneReaderEvidence({...route,q:negative}).rows.length,0,negative);
    assert.deepEqual(frBanAtlasRows({...route,q:negative},mdallReleaseWithSameCompanyWitness),[],negative);
  }
  for(const x of [{jurisdiction:'GB'},{jurisdiction:''},{record:'30457843800018'},{page:'evidence'},{page:'partners'}])
    assert.equal(frSireneReaderEvidence({...route,q:'30457843800018',...x}),undefined);
  assert.equal(frSireneReaderEvidence(route).legalUnit.siren,'305151409');
  assert.equal(frSireneReaderEvidence({...route,q:'347897985'}).rows.length,3);
});


test('STAGO BIOCARE is one exact France-scoped administrative seat, not a canonical, procurement or map join',async()=>{
  const checked=load('../lanes/c02-biocare-sirene-denominator/receipt.json');
  assert.equal(createHash('sha256').update(checked).digest('hex'),'0179acf7d78915f518db354372ff6e0ee1acc6a55432589ca2923efa2d723ac9');
  const packet=JSON.parse(checked);
  const projection=JSON.parse(load('../src/fr-sirene-biocare.runtime.json'));
  const {frSireneReaderEvidence}=await import('../src/fr-sirene-establishments.ts');
  const {frBanAtlasRows}=await import('../src/atlas/fr-ban-address-atlas.ts');
  const {mdallReleaseWithSameCompanyWitness}=await import('../src/mapped-business-address.ts');
  const {schemaVersion,capturedOnUtc,dataset,apiAccessTerms,legalUnit:u,establishmentUpdateTimestampFromMatchingRecord}=packet;
  const legalUnit={siren:u.siren,name:u.legalName,registryEstablishments:u.registryEstablishments,
    administrativelyOpen:u.administrativelyOpen,administrativelyClosed:u.administrativelyClosed,
    opposition_diffusion_commerciale:u.opposition_diffusion_commerciale,updateFieldsAsSupplied:u.updateFieldsAsSupplied};
  assert.deepEqual(projection,{schemaVersion,capturedOnUtc,dataset,apiAccessTerms,legalUnit,
    establishmentUpdateTimestampFromMatchingRecords:establishmentUpdateTimestampFromMatchingRecord,
    establishments:packet.establishments.map(({siret,registryRole,registryCreationDate,administrativeState,registryClosureDate})=>
      ({siret,registryRole,registryCreationDate,administrativeState,registryClosureDate})),
    originals:packet.originals.map(({requestKey,locator,sha256,bytes})=>({requestKey,locator,sha256,bytes})),
  });
  assert.doesNotMatch(JSON.stringify(projection),/municipality|naf|address|BOAMP|search\?q=|latitude|longitude/i);
  for(const q of ['841025711','84102571100018',' STAGO BIOCARE ']){
    const v=frSireneReaderEvidence({...route,q});
    assert.equal(v.legalUnit.siren,'841025711');
    assert.deepEqual([v.totals.total,v.totals.open,v.totals.closed,v.totals.asOf],[1,1,0,'2026-12-04']);
    assert.deepEqual(v.totals.legalUnitSourceFields,{...u.updateFieldsAsSupplied,opposition_diffusion_commerciale:true});
    assert.equal(v.rows.length,1);
    const [{row,source,snapshot}]=v.rows;
    assert.deepEqual([row.siret,row.registryType,row.registryCreationDate,snapshot.state,snapshot.closureDate],
      ['84102571100018','registered_seat','2018-06-29','A',null]);
    assert.equal(row.registryMunicipalityLabel,'');
    assert.equal(row.activityCode,undefined);
    assert.equal(source.url,undefined);
    assert.equal(source.indexedAuditPage,undefined);
  }
  const own={...route,q:'84102571100018'};
  assert.deepEqual(selectClaims(release,own),[]);
  assert.deepEqual(evidenceExportRows(release,{...own,page:'evidence'}),[]);
  assert.deepEqual(frBanAtlasRows(own,mdallReleaseWithSameCompanyWitness),[]);
  assert.equal(frSireneEvidence(own).rows.length,0);
  for(const q of ['84102571100019','8410257110001','84102571','00018','BIOCARE','2018-06-29'])
    assert.ok(frSireneReaderEvidence({...route,q}).rows.every(x=>x.row.siret!=='84102571100018'),q);
  for(const x of [{jurisdiction:'GB'},{jurisdiction:''},{record:'84102571100018'},{page:'evidence'},{page:'partners'}])
    assert.equal(frSireneReaderEvidence({...own,...x}),undefined);
  assert.equal(frSireneReaderEvidence(route).rows.length,13);
  assert.equal(frSireneReaderEvidence({...route,q:'347897985'}).rows.length,3);
  assert.equal(frSireneReaderEvidence({...route,q:'304578438'}).rows.length,2);
});

test('HOLDING GROUPE DIAGNOSTIC projects only its reviewed complete administrative seat and no canonical or geographic record',async()=>{
  const audit=JSON.parse(load('../lanes/c02-fr-legal-admin-denominator/receipt.json'));
  const projection=JSON.parse(load('../src/fr-sirene-hgd.runtime.json'));
  const {frSireneReaderEvidence,frSireneAdditionalLegalUnits}=await import('../src/fr-sirene-establishments.ts');
  const siren='808514277',siret='80851427700017',name='HOLDING GROUPE DIAGNOSTIC';
  const unit=audit.units.find(x=>x.siren===siren);
  assert.equal(unit.legalNameAsFiled,name);
  assert.equal(unit.publicDiffusionCode,'O');
  assert.equal(unit.opposition_diffusion_commerciale,true);
  assert.deepEqual(unit.denominator,{sourceReportedEstablishmentRecords:1,sourceReportedOpenEstablishmentRecords:1,
    exactRecordsChecked:1,exactOpenRecordsChecked:1,exactClosedRecordsChecked:0,additionalExactKeysUnresolved:0,status:'complete'});
  const [record]=unit.establishments;
  assert.equal(record.siret,siret);
  assert.equal(record.keyDisposition,'new-exact-key');
  assert.equal(record.registryRoleAtCapture,'registered-seat');
  assert.equal(record.publicDiffusionCode,'O');
  assert.deepEqual(projection,{
    schemaVersion:1,capturedOnUtc:audit.captureDateUtc,dataset:audit.dataset,licenceUrl:audit.licence,apiAccessTerms:audit.apiAccessTerms,
    establishmentUpdateTimestampFromMatchingRecords:record.establishmentUpdateTimestampFromMatchingRecord,
    legalUnit:{siren,name,registryEstablishments:unit.denominator.sourceReportedEstablishmentRecords,
      administrativelyOpen:unit.denominator.exactOpenRecordsChecked,administrativelyClosed:unit.denominator.exactClosedRecordsChecked,
      opposition_diffusion_commerciale:true,updateFieldsAsSupplied:unit.legalUnitSourceUpdateFieldsAsSupplied},
    establishments:[{siret,registryRole:'seat',registryCreationDate:record.registryCreationDate,administrativeState:record.administrativeState,
      registryClosureDate:record.registryClosureDate}],
    originals:audit.originals.filter(x=>[siren,siret].includes(x.selector)).map(({selector,locator,bytes,sha256})=>({requestKey:selector,locator,bytes,sha256})),
  });
  assert.doesNotMatch(JSON.stringify(projection),/401011168|511603987|989844345|search\?q=|registeredMunicipality|geocodes|activityCode|address/i);
  assert.equal(frSireneAdditionalLegalUnits.filter(x=>x.siren===siren).length,1);
  for(const q of [siren,siret,name,' '+name.toLowerCase()+' ']){
    const view=frSireneReaderEvidence({...route,q});
    assert.equal(view.scope,'exact-keys');
    assert.deepEqual(view.legalUnit,{siren,legalName:name});
    assert.deepEqual([view.totals.total,view.totals.open,view.totals.closed],[1,1,0]);
    assert.deepEqual(view.rows.map(({row,snapshot})=>[row.siret,row.registryType,row.registryMunicipalityLabel,row.registryCreationDate,snapshot.state,snapshot.closureDate]),
      [[siret,'registered_seat','','2014-12-12','A',null]]);
    assert.equal(view.rows[0].row.activityCode,undefined);
    assert.equal(view.rows[0].source.url,undefined);
    assert.equal(view.unitSource.url,undefined);
    assert.equal(view.unitSource.sha256,projection.originals[0].sha256);
    assert.equal(view.rows[0].source.sha256,projection.originals[1].sha256);
    assert.deepEqual(view.totals.legalUnitSourceFields,{...unit.legalUnitSourceUpdateFieldsAsSupplied,opposition_diffusion_commerciale:true});
    assert.deepEqual(view.sources,{source:'Recherche d’entreprises API',registryProducer:'Insee',publisher:'DINUM',
      sireneDataLicence:'Licence Ouverte 2.0',sireneDataset:audit.dataset,sireneLicenceUrl:audit.licence});
  }
  for(const q of ['80851427700018','8085142770001','80851427','00017','HGD','GROUP(E) DIAGNOSTIC','SIRET '+siret,'40101116800036','51160398700021','98984434500037','84102571100018'])
    assert.ok(frSireneReaderEvidence({...route,q}).rows.every(x=>x.row.siret!==siret),q);
  for(const x of [{jurisdiction:''},{jurisdiction:'GB'},{page:'evidence'},{record:siret}])
    assert.equal(frSireneReaderEvidence({...route,q:siret,...x}),undefined);
  assert.equal(frSireneReaderEvidence(route).rows.length,13);
  assert.equal(frSireneReaderEvidence({...route,q:'841025711'}).rows.length,1);

  const all=evidenceExportRows(release,{page:'evidence',q:'',jurisdiction:'',record:''});
  for(const payload of [JSON.stringify(release),evidenceExportCsv(all),evidenceExportJson(release.releaseId,all)])
    assert.ok(!payload.includes(siret)&&!payload.includes(projection.originals[1].sha256));
});
