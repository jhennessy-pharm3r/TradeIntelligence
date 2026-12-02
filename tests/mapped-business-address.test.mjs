import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import release from '../public/data/release.json' with {type:'json'};
import runtime from '../lanes/l-nrw-building-address-reader/runtime.json' with {type:'json'};
import receipt from '../lanes/l-nrw-building-address-eligibility/receipt.json' with {type:'json'};
import {facilityArchive,selectedFacilityEvidence} from '../src/fda-facility-evidence.ts';
import {selectMappedBusinessAddress,mdallReleaseWithSameCompanyWitness} from '../src/mapped-business-address.ts';

const route={page:'organization',q:'3003943960',jurisdiction:'US',record:'fda-facility-3003943960'};
const record=selectedFacilityEvidence(route);
const releaseSha=createHash('sha256').update(readFileSync(new URL('../public/data/release.json',import.meta.url))).digest('hex');
const pick=(r=route,f=record,a=facilityArchive.sha256,c=releaseSha)=>selectMappedBusinessAddress(r,f,a,c);

test('runtime is exactly the single source point and publication witness, not a geocoded release',()=>{
  const s=receipt.source,p=receipt.address_point,m=s.members.find(x=>x.name==='gebref.txt');
  assert.deepEqual(runtime.point,{oid:p.oid,record:p.logical_data_record_no_header,placementCode:p.source_quality_code,
    crs:p.crs,datum:p.datum,grid:p.projected_grid,unit:p.coordinate_units,easting:p.source_easting,northing:p.source_northing,
    decimals:p.encoded_decimal_places,horizontalAccuracyMetres:p.horizontal_accuracy_metres});
  assert.equal(mdallReleaseWithSameCompanyWitness,releaseSha);
  assert.deepEqual(pick(route,record,facilityArchive.sha256,runtime.scope.companyWitnessReleaseSha),pick());
  assert.equal(runtime.scope.companyWitnessReleaseSha,receipt.scope.company_observation.canonical_release_sha256);
  assert.equal(runtime.scope.separateCompanyRecordId,receipt.scope.company_observation.claim_id);
  const c=release.claims.find(x=>x.id===runtime.scope.separateCompanyRecordId);
  assert.equal(c.grain,'Company-reported site');
  assert.equal(c.jurisdiction,'DE');
  assert.equal(release.sources.find(x=>x.id===c.sourceId).url,receipt.scope.company_observation.source_url);
  assert.deepEqual(runtime.source,{publisher:s.publisher,archiveURL:s.archive_url,catalogueURL:s.catalogue_url,
    formatURL:s.data_format_url,licence:s.licence,licenceURL:s.licence_url,archiveSHA256:s.archive_sha256,member:m.name,
    memberSHA256:m.sha256,memberPackagingDate:'2026-10-15',capturedOn:s.author_capture_date_utc,
    secondaryDatasetRevision:p.alkis_secondary_data_revision_date});
  assert.equal(receipt.counts.hazard_links_run,0);
  assert.equal(receipt.counts.operating_site_surveys_admitted,0);
  assert.deepEqual(pick().companyRoute,{page:'organization',q:'',jurisdiction:'DE',record:'stago-lemgo-site'});
  assert.equal(pick({...route,jurisdiction:''}).point.oid,p.oid);
});

test('wrong routes, identity, address, sources and canonical vintage fail closed',()=>{
  for(const r of [
    {...route,jurisdiction:'DE'}, {...route,jurisdiction:'FR'}, {...route,page:'trade'},
    {...route,record:''}, {...route,record:'stago-lemgo-site'}, {...route,q:'unrelated'}
  ])assert.equal(pick(r),undefined);
  for(const partial of [
    {id:'fda-facility-2245451'}, {fei:'2245451'}, {registration:'117876'},
    {name:'TCoag'}, {locator:'Registration.txt, record 1414 (header included)'},
    {address:{...record.address,country:'US'}},{address:{...record.address,postal:'-'}},
    {address:{...record.address,line1:'LEHBRINKSWEG 999'}},{address:{...record.address,line2:'Suite 5'}}
  ])assert.equal(pick(route,{...record,...partial}),undefined);
  assert.equal(pick(route,record,'0'.repeat(64)),undefined);
  assert.equal(pick(route,record,facilityArchive.sha256,'0'.repeat(64)),undefined);
  for(const fei of ['2245451','3001573851','3003565434','3008386529','3009022753']){
    const r={...route,q:'',record:'fda-facility-'+fei};
    assert.equal(pick(r,selectedFacilityEvidence(r)),undefined);
  }
});
