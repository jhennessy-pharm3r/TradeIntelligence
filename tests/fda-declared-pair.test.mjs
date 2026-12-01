import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {facilityArchive,selectFacilityEvidence} from '../src/fda-facility-evidence.ts';
import {fdaDeclaredPairFor} from '../src/fda-declared-pair.ts';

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
