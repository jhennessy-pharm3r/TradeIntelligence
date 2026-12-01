import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {historicalRefusalAddress} from '../src/historical-refusal-address.ts';

const release=JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url)));
const receipt=JSON.parse(readFileSync(new URL('../lanes/c-fda-identity/registration-identity-receipt.json',import.meta.url)));
const claim=release.claims.find(c=>c.id==='fda-refusal-line-ca5a98fe036e92e7ea23');
const sourceOf=c=>release.sources.find(s=>s.id===c.sourceId);
const source=sourceOf(claim);
const other=release.claims.find(c=>c.grain===claim.grain&&c.id!==claim.id);

test('one existing refusal gets the exact dated manufacturer-reported address with no weekly registration change',()=>{
  assert.deepEqual(historicalRefusalAddress(claim,source),{
    fei:'3009022753', refusalDate:'2026-04-21',
    locator:'REFUSAL_ENTRY_2024-Oct2026.csv, data row 50318 (line 50319 at end of record)',
    line1:'Southern Cross Road',line2:'',locality:'Bray',province:'Co. WICKLOW',country:'IE'
  });
  assert.deepEqual(release.claims.filter(c=>historicalRefusalAddress(c,sourceOf(c))).map(c=>c.id),[claim.id]);
  assert.deepEqual(receipt.projection.unresolved_feis,['3002806856','3009022753']);
});

test('never attaches on altered identity, date, locator, receipt or the other genuine FDA source',()=>{
  for(const patch of [
    {id:other.id},{title:'Different manufacturer'},{originalId:'3008386529'},{date:'2026-04-22'},
    {locator:other.locator},{topic:'organization'},{jurisdiction:'IE'},{grain:'FDA shipment line'}
  ])assert.equal(historicalRefusalAddress({...claim,...patch},source),undefined);
  for(const patch of [
    {sha256:'0'.repeat(64)},{url:'https://example.com/2024.zip'},{accessMethod:'official-index'}
  ])assert.equal(historicalRefusalAddress(claim,{...source,...patch}),undefined);
  assert.equal(historicalRefusalAddress({...claim,sourceId:other.sourceId},sourceOf(other)),undefined);
});

test('runtime contains only the one checked address and its matching 2024-present source',()=>{
  const read=name=>JSON.parse(readFileSync(new URL('../lanes/c-historical-refusal/'+name,import.meta.url)));
  const {projection}=read('historical-refusal-address-receipt.json');
  const slim=read('refusal-address-runtime.json');
  assert.equal(projection.observations.length,1);
  const row=projection.observations[0];
  assert.equal(row.evidence_grain,'FDA refusal line; manufacturer as reported');
  const sources=projection.sources.filter(s=>s.group===row.source_group&&s.member===row.source_member);
  assert.equal(sources.length,1);
  const s=sources[0];
  assert.equal(s.group,'2024-present');
  assert.deepEqual(slim,{
    observation:{id:row.observation_id,fei:row.manufacturer_fei,name:row.manufacturer_name_as_reported,
      date:row.refusal_date,dataRecord:row.data_record,physicalLine:row.csv_physical_line_at_record_end,
      line1:row.address_line_1_as_reported,line2:row.address_line_2_as_reported,locality:row.locality_as_reported,
      province:row.province_as_reported,country:row.manufacturer_country_as_reported},
    source:{group:s.group,member:s.member,url:s.url,sha256:s.sha256}
  });
});
