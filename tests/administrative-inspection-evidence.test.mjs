import {test} from 'node:test';
import assert from 'node:assert/strict';
import receipt from '../lanes/fr-taverny-georisques-visit-metadata/receipt.json' with {type:'json'};
import {selectAdministrativeVisits,tavernyAdministrativeVisits as runtime} from '../src/administrative-inspection-evidence.ts';

const base={page:'organization',jurisdiction:'FR',record:'',q:''};
const siret='30515140900078';

test('minimal projection uses only approved metadata, two distinct detail fingerprints and reuse attribution',()=>{
  const {metadata:m,captureSets:c,rights:r,retrievedOnUtc}=receipt;
  const keys=['firmAsDisplayed','municipality','jurisdiction','georisquesEstablishmentNumber','siretAsDisplayed',
    'establishmentLocator','visitLocator','visitsAsListed','reportIssueDate','reportPublicationDate','publisherRecordUpdateDate'];
  const detail=(label)=>c[label].verifiedBytes.find(v=>v.file==='detail.html');
  assert.deepEqual(runtime,{...Object.fromEntries(keys.map(k=>[k,m[k]])),retrievedOnUtc,source:{
    publisher:r.publisher,url:detail('author').originalUrl,licence:r.publicFacts,licenceUrl:r.licenceUrl,
    originalDigests:['author','independent'].map(capture=>({capture,digest:detail(capture).sha256}))
  }});
  assert.equal(detail('author').originalUrl,detail('independent').originalUrl);
  assert.notEqual(detail('author').sha256,detail('independent').sha256);
  assert.deepEqual(runtime.visitsAsListed.map(x=>x.visitDate),['2025-03-25','2024-03-29']);
  assert.equal(runtime.reportIssueDate,null);
  assert.equal(runtime.reportPublicationDate,null);
  assert.equal(runtime.publisherRecordUpdateDate,null);
});

test('only exact full SIRET resolves positive, never nearby labels, related keys or another route',()=>{
  const select=(s)=>selectAdministrativeVisits({...base,...s},runtime);
  assert.deepEqual(select({}).target,{...base,q:siret});
  assert.equal(select({}).mode,'entry');
  assert.equal(select({q:siret}).mode,'inspection');
  for(const q of ['30515140900144','305151409','0006510732','06510732','00078','3051514090007',
    '305151409000780','Taverny','Diagnostica Stago','2025-03-25','Lemgo','3003943960']){
    assert.equal(select({q}),undefined,q);
  }
  for(const s of [{page:'products'},{page:'evidence'},{page:'trade'},{page:'partners'},{jurisdiction:''},
    {jurisdiction:'US'},{record:'30515140900078'},{record:'fda-facility-3003943960'}]){
    assert.equal(select({q:siret,...s}),undefined);
  }
});
