import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {evidenceExportRows,EVIDENCE_EXPORT_FIELDS} from '../src/evidence-export.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {accessGudiD,accessGudiDEquipment,equipmentReceiptPin,udiClaim,udiSource} from '../src/udi-policy.ts';

const load=()=>JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url)));
const raw=readFileSync(new URL('../'+equipmentReceiptPin.path,import.meta.url));
const receipt=JSON.parse(raw);
const r=validateRelease(load());
const cohorts=Object.values(accessGudiDEquipment);
const forQuery=route=>selectClaims(r,parseRoute(route));

test('admit four exact hashed equipment rows with explicit null catalogue and no commercial link key',()=>{
  assert.equal(createHash('sha256').update(raw).digest('hex'),equipmentReceiptPin.sha256);
  assert.deepEqual(r.inputs.find(x=>x.path===equipmentReceiptPin.path),equipmentReceiptPin);
  assert.equal(r.schemaVersion,'0.11');
  assert.equal(r.asOf,'2026-12-02');
  assert.equal(r.sources.length,40);
  assert.equal(r.claims.length,110);
  assert.equal(r.receipt.downloaded,27);
  assert.equal(r.claims.filter(c=>c.udiScope).length,11);
  for(const {identity:i,captures} of receipt.records){
    const id='gudid-'+i.primaryDi;
    const c=r.claims.find(c=>c.id===id);
    const s=r.sources.find(s=>s.id===id);
    assert.deepEqual(c.udiScope,{
      brand:i.brand,model:i.versionModelNumber,catalogNumber:null,labeler:i.reportedLabeler,
      issuingAgency:i.issuingAgency,publicRecordKey:i.publicDeviceRecordKey,
      publicVersionDate:i.publicVersionDate,publicVersionNumber:i.publicVersionNumber,
    });
    assert.equal(c.originalId,i.primaryDi);
    assert.equal(c.date,i.devicePublishDate);
    assert.equal(c.relatedKey,'');
    assert.equal(c.facilityClaimId,'');
    assert.equal(c.topic,'products');
    assert.equal(c.jurisdiction,'US');
    assert.equal(c.grain,'AccessGUDID primary DI');
    assert.ok(!('roleProfile' in c||'decisionScope' in c||'catalogueScope' in c));
    assert.equal(s.url,captures.di.url);
    assert.equal(s.sha256,captures.di.sha256);
    assert.equal(s.retrievedAt,receipt.capturedOnUtc);
    assert.equal(s.rights,'link-only');
    assert.equal(s.accessMethod,'original-bytes');
    assert.deepEqual(c,udiClaim(accessGudiDEquipment[i.primaryDi]));
    assert.deepEqual(s,udiSource(accessGudiDEquipment[i.primaryDi]));
  }
  // Do not redate the old software observations or change their exact relation keys.
  for(const row of Object.values(accessGudiD)){
    const c=r.claims.find(c=>c.originalId===row.di);
    const s=r.sources.find(s=>s.id===c.sourceId);
    assert.equal(c.relatedKey,row.catalog);
    assert.equal(c.udiScope.catalogNumber,row.catalog);
    assert.equal(c.udiScope.publicVersionNumber,undefined);
    assert.equal(s.retrievedAt,'2026-12-01');
  }
  assert.equal(r.sources.find(s=>s.id==='fda-refusal-archive-2011-2013').retrievedAt,'2026-12-01');
});

test('validator fails closed on null omission, fake REF, role/claim fields and misassigned exact provenance',()=>{
  const id='gudid-03607450590265';
  for(const corrupt of [
    c=>delete c.udiScope.catalogNumber,
    c=>c.udiScope.catalogNumber='59026',
    c=>c.udiScope.catalogNumber='059026',
    c=>c.udiScope.catalogNumber='',
    c=>c.relatedKey='59026',
    c=>c.relatedKey='87111',
    c=>c.udiScope.model='59013',
    c=>c.udiScope.publicRecordKey='c16c4828-7b0c-4239-8162-085c94c8c963',
    c=>delete c.udiScope.publicVersionNumber,
    c=>c.date='2026-12-02',
    c=>c.finding+=' Published under catalogue number 59026.',
    c=>c.jurisdiction='CA',
    c=>c.facilityClaimId='stago-lemgo-site',
    c=>c.decisionScope={application:'K212183'},
    c=>c.sourceId='gudid-03607450590135',
    (_,s)=>s.retrievedAt='2026-12-01',
    (_,s)=>s.publisher='Unverified source',
    (_,s)=>s.sha256='1'.repeat(64),
    (_,s)=>s.url=s.url.replace('?di=','?record_key='),
    (_,s)=>s.terms='unreviewed',
    (_,__,a)=>a.inputs.find(x=>x.path===equipmentReceiptPin.path).sha256='0'.repeat(64),
    (_,__,a)=>a.claims[0].sourceId=id,
    (_,__,a)=>a.asOf='2026-12-01',
    (_,__,a)=>a.schemaVersion='0.10',
  ]){
    const copy=load();
    corrupt(copy.claims.find(c=>c.id===id),copy.sources.find(s=>s.id===id),copy);
    assert.throws(()=>validateRelease(copy));
  }
});

test('canonical label search yields separate rows; exact DIs never join other country/topic or export below scope',()=>{
  const matches=forQuery('#/products?q=STA+R+Max%C2%AE&country=US').filter(c=>c.udiScope);
  assert.deepEqual(matches.map(c=>c.udiScope.model),['59026','59013','59010','59027']);
  assert.ok(matches.every(c=>c.relatedKey===''));
  for(const row of cohorts){
    assert.deepEqual(forQuery('#/products?country=US&q='+row.di).map(c=>c.originalId),[row.di]);
    for(const scope of ['products?country=CA&','products?country=VN&','organization?','trade?','partners?'])
      assert.deepEqual(forQuery('#/'+scope+'q='+row.di),[]);
  }
  const route=parseRoute('#/evidence?q=STA+R+Max%C2%AE&country=US');
  const canonical=selectClaims(r,route);
  const exported=evidenceExportRows(r,route);
  assert.deepEqual(exported.map(x=>x.claim_id),canonical.map(c=>c.id));
  const eq=exported.filter(x=>matches.some(c=>c.id===x.claim_id));
  assert.equal(eq.length,4);
  for(const row of eq){
    assert.deepEqual(Object.keys(row),[...EVIDENCE_EXPORT_FIELDS]);
    assert.equal(row.date_basis,'record-date');
    assert.equal(row.release_id,r.releaseId);
    assert.equal(row.evidence_route,'#/evidence?country=US&record='+row.claim_id);
    assert.ok(!('catalogNumber' in row||'udiScope' in row||'model' in row));
  }
  assert.deepEqual(evidenceExportRows(r,{...route,jurisdiction:'CA'}),[]);
});
