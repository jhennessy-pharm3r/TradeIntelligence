import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const load=relative=>JSON.parse(readFileSync(new URL(relative,import.meta.url)));
const receipt=load('../lanes/d-j-ca-mdall/receipt.json');
const runtime=load('../public/data/release.json');
const {company,licences,equipment,nameSearchReceipts,emptyQueryControls}=receipt.projection;

test('Health Canada MDALL source pins allow only the two exact original name responses in canonical scope',()=>{
  assert.equal(receipt.jurisdiction,'CA');
  assert.match(receipt.attribution,/Open Government Licence/);
  assert.equal(Object.entries(receipt.sources).length,16);
  const endpoints=new Set(['company','licence','device','deviceidentifier']);
  for(const input of Object.values(receipt.sources)){
    const u=new URL(input.url);
    assert.equal(u.origin,'https://health-products.canada.ca');
    assert.ok(endpoints.has(u.pathname.split('/')[3]));
    assert.equal(u.searchParams.get('type'),'json');
    assert.match(input.sha256,/^[a-f0-9]{64}$/);
    assert.ok(Number.isInteger(input.bytes)&&input.bytes>0);
  }
  const intersection=runtime.sources.filter(s=>Object.values(receipt.sources).some(origin=>origin.url===s.url));
  assert.deepEqual(intersection.map(s=>s.id),['mdall-ca-name-sta-compact-max','mdall-ca-name-sta-r-max']);
  assert(intersection.every(s=>Object.values(receipt.sources).some(origin=>origin.url===s.url&&origin.sha256===s.sha256)));
  assert.ok(!runtime.claims.some(c=>c.originalId==='103099'));
});

test('MDALL equipment must retain parent licence and distinct device/add/remove grains',()=>{
  assert.deepEqual(company,{company_id:103099,company_name:'DIAGNOSTICA STAGO SAS'});
  assert.deepEqual(licences.map(l=>l.original_licence_no),[14320,14329,69138,97027]);
  assert.ok(licences.every(l=>l.company_id===103099&&l.last_refresh_dt==='2026-11-30'));
  assert.deepEqual(equipment.map(({device:d})=>[d.original_licence_no,d.device_id,d.trade_name,d.first_licence_dt,d.end_date]),[
    [14320,1007616,'STA COMPACT MAX','2019-01-04',null],
    [14329,591477,'STA COMPACT MAX','2013-07-31',null],
    [69138,812253,'STA R MAX','2015-12-31','2017-03-29'],
    [97027,812253,'STA R MAX','2020-01-06',null],
  ]);
  assert.deepEqual(equipment[2].independentLocator,{source:'dn-sta-r-max-archived.json',recordIndex:0});
  assert.deepEqual(equipment[3].independentLocator,{source:'device-812253.json',recordIndex:null});
  const ids=equipment.flatMap(e=>e.identifiers);
  assert.equal(ids.length,9);
  assert.equal(new Set(ids.map(r=>r.device_identifier)).size,7);
  assert.deepEqual(ids.filter(r=>r.device_identifier==='58989').map(r=>[r.original_licence_no,r.device_id]),[
    [14320,1007616],[14329,591477],
  ]);
  assert.ok(equipment[2].identifiers.every(r=>r.end_date==='2017-03-29'));
  assert.deepEqual(nameSearchReceipts,{
    'dn-sta-compact-max.json':{returnedRows:3,matchedRows:2},
    'dn-sta-r-max.json':{returnedRows:4,matchedRows:2},
  });
  assert.deepEqual(emptyQueryControls.map(r=>r.returnedRows),[0,0]);
});
