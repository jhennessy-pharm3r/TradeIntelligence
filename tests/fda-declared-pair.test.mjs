import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {facilityArchive,selectFacilityEvidence} from '../src/fda-facility-evidence.ts';
import {additionalFdaDeclaredPairsFor,fdaDeclaredPairFor} from '../src/fda-declared-pair.ts';

const read=name=>JSON.parse(readFileSync(new URL('../lanes/gh-fda-declared-pair/'+name,import.meta.url)));
const approved=read('receipt.json');
const runtime=read('runtime.json');
const rows=selectFacilityEvidence({page:'organization',q:'',jurisdiction:'US',record:''});
const raw=approved.observation;
const entity=x=>({fei:x.fei,name:x.establishment_name_as_filed,registrationKey:x.registration_key,
  registrationNumber:x.registration_number_as_filed,filedCountry:x.filed_address_country,record:x.logical_record_including_header});

test('one admitted observation; runtime exactly equals projection, no discovery or probe fields',()=>{
  assert.deepEqual(runtime,{
    packagingDate:approved.weekly_member_packaging_date,retrievedOn:approved.retrieved_on,jurisdiction:approved.jurisdiction,
    publisher:approved.publisher,layoutUrl:approved.layout_url,fileId:raw.fda_file_id,
    manufacturer:entity(raw.manufacturer_as_filed),importer:entity(raw.importer_as_filed),
    effectiveStart:raw.role_effective_start,effectiveEnd:raw.role_effective_end,
    sources:approved.sources.map(({kind,url,sha256,member})=>({kind,url,sha256,member})),
    reports:raw.reports.map(x=>({kind:x.source_direction,
      title:approved.sources.find(s=>s.kind===x.source_direction).fda_layout_heading,
      record:x.logical_record_including_header,...(x.source_row_id?{rowId:x.source_row_id}:{})}))
  });
  assert.equal(runtime.effectiveStart,null);
  assert.equal(runtime.effectiveEnd,null);
});

test('strictly exact registration archive and two facility identities; never inherit to similar or unresolved FEIs',()=>{
  const included=rows.filter(r=>fdaDeclaredPairFor(r,facilityArchive.sha256));
  assert.deepEqual(included.map(r=>r.fei),['2245451','3001573851']);
  assert.deepEqual(included.map(r=>fdaDeclaredPairFor(r,facilityArchive.sha256).other.fei),['3001573851','2245451']);
  const gen=rows.find(r=>r.fei==='3001573851');
  for(const patch of [{fei:'3003565434'},{registration:'2245451'},{name:'Different as-filed name'},
      {locator:'Registration.txt, record 71 (header included)'},{address:{...gen.address,country:'US'}}]){
    assert.equal(fdaDeclaredPairFor({...gen,...patch},facilityArchive.sha256),undefined);
  }
  assert.equal(fdaDeclaredPairFor(gen,'0'.repeat(64)),undefined);
});

test('additional exact reporting summaries are a separately owned allowlist, with no source rows or scope widening',()=>{
  const proof=JSON.parse(readFileSync(new URL('../lanes/c03-fda-registered-import-reporting/receipt.json',import.meta.url)));
  const projection=read('additional.runtime.json');
  const originalRegistration=JSON.parse(readFileSync(new URL('../lanes/c-fda-identity/registration-identity-receipt.json',import.meta.url)));
  const registrar=new Map(originalRegistration.projection.rows.map(x=>[x.fei,x]));
  const expected=proof.additionalPairs.map(({manufacturerAsFiled,counts})=>{
    const source=registrar.get(manufacturerAsFiled.fei);
    assert.equal(source.registration_key,manufacturerAsFiled.registrationKey);
    return {manufacturer:{fei:source.fei,name:source.establishment_name_as_filed,registrationKey:source.registration_key,
      registrationNumber:source.registration_number,filedCountry:source.country,record:source.logical_record_including_header},
    counts:{manufacturerReportRows:counts.manufacturerReportRows,importerReportRows:counts.importerReportRows,
      distinctPairFileIds:counts.distinctPairFileIds,bothReportingDirections:counts.bothReportingDirections,
      manufacturerReportOnly:counts.manufacturerReportOnly,importerReportOnly:counts.importerReportOnly,
      exactManufacturerListingCompanions:counts.bothReportingDirectionsWithExactManufacturerListing+
       counts.manufacturerReportOnlyWithExactManufacturerListing+counts.importerReportOnlyWithExactManufacturerListing}};
  });
  assert.deepEqual(projection,{
    packagingDate:proof.memberPackagingDateUnzoned,reviewedOn:proof.reviewedOnUtc,jurisdiction:'US',
    registrationSha256:facilityArchive.sha256,
    receiptUrl:'https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/cf2ec9cdbbd1f2def57602c977e3563edec7c00a/lanes/c03-fda-registered-import-reporting/receipt.json',
    pairs:expected
  });
  const selected=rows.map(row=>[row.fei,additionalFdaDeclaredPairsFor(row,facilityArchive.sha256)?.visible.length??0]);
  assert.deepEqual(Object.fromEntries(selected.filter(([,n])=>n>0)),
    {'2245451':3,'3003565434':1,'3003943960':1,'3008386529':1});
  for(const fei of ['2245451','3003565434','3003943960','3008386529']){
    const selected=rows.find(r=>r.fei===fei);
    assert.equal(additionalFdaDeclaredPairsFor({...selected,locator:'wrong weekly source locator'},facilityArchive.sha256),undefined);
    assert.equal(additionalFdaDeclaredPairsFor({...selected,name:'Different filed identity'},facilityArchive.sha256),undefined);
    assert.equal(additionalFdaDeclaredPairsFor(selected,'0'.repeat(64)),undefined);
  }
  const ireland=rows.find(r=>r.fei==='3008386529');
  assert.equal(additionalFdaDeclaredPairsFor({...ireland,fei:'3009022753'},facilityArchive.sha256),undefined);
});

test('weekly boundary addendum is restricted to fixed aggregate receipt values',()=>{
  const original=readFileSync(new URL('../lanes/c03-fda-weekly-directional-boundary/receipt.json',import.meta.url));
  const source=JSON.parse(original),[held]=source.outsideMatrixHeldReporting;
  assert.equal(held.scopeEndpointFei,'2245451');
  const projection=read('boundary.runtime.json');
  assert.equal(createHash('sha256').update(original).digest('hex'),'11f74f8469c04a87a666350ba8cb9ae11380657aa3454c890eedacb5d78102d3');
  assert.deepEqual(projection,{
    packagingDate:source.memberPackagingDateUnzoned,registrationSha256:facilityArchive.sha256,
    checkedRegistrationKeys:source.scopeIdentityCounts.exactWeeklyFiledFeis,
    alreadyReviewedPairs:source.pairMatrixStatusCounts.already_replayed_exact_pair,
    noLiteralMatchPairs:source.pairMatrixStatusCounts.no_literal_match_in_either_replayed_file,
    heldImporterReportRows:held.importerReportRows,
    unresolvedManufacturerKeys:held.distinctUnresolvedCounterpartyRegistrationKeys,
    heldFileKeysAlsoInReviewedPairs:held.bareFileIdsAlsoInReviewedExactPairs,
    receiptSha256:'11f74f8469c04a87a666350ba8cb9ae11380657aa3454c890eedacb5d78102d3',
    methodUrl:'https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/e9db2e5ddb97155873ba3be6305cefbe353ff8f0/lanes/c03-fda-weekly-directional-boundary/README.md',
  });
  assert.equal(additionalFdaDeclaredPairsFor(rows.find(r=>r.fei==='3001573851'),facilityArchive.sha256),undefined);
  assert.deepEqual(additionalFdaDeclaredPairsFor(rows.find(r=>r.fei==='2245451'),facilityArchive.sha256).scopeCheck,projection);
});
