import {test} from 'node:test';
import assert from 'node:assert/strict';
import receipt from '../lanes/fr-taverny-georisques-visit-metadata/receipt.json' with {type:'json'};
import reports from '../lanes/c02-fr-taverny-report-metadata/receipt.json' with {type:'json'};
import {selectAdministrativeVisits,tavernyAdministrativeVisits as runtime} from '../src/administrative-inspection-evidence.ts';

const base={page:'organization',jurisdiction:'FR',record:'',q:''};
const siret='30515140900078';

test('one allowlisted projection attaches original report metadata to exactly two existing visit events',()=>{
  const {metadata:m,captureSets:c,rights:r,retrievedOnUtc}=receipt;
  const keys=['firmAsDisplayed','municipality','jurisdiction','georisquesEstablishmentNumber','siretAsDisplayed',
    'establishmentLocator','visitLocator','publisherRecordUpdateDate'];
  const detail=(label)=>c[label].verifiedBytes.find(v=>v.file==='detail.html');
  assert.equal(reports.siret,m.siretAsDisplayed);
  assert.equal(reports.georisquesEstablishmentCode,m.georisquesEstablishmentNumber);
  const reportFields=['reportDateAsPrinted','publisherReferenceAsPrinted','datePrefixOnAttachmentLabel',
    'coverLocator','publisherIndexLocator','publicPostingDate'];
  const visitsAsListed=m.visitsAsListed.map(visit=>{
    const matches=reports.records.filter(record=>record.existingVisitDateLink===visit.visitDate);
    assert.equal(matches.length,1);
    return {...visit,report:Object.fromEntries(reportFields.map(k=>[k,matches[0][k]]))};
  });
  assert.equal(reports.records.length,visitsAsListed.length);
  assert.deepEqual(runtime,{...Object.fromEntries(keys.map(k=>[k,m[k]])),visitsAsListed,retrievedOnUtc,source:{
    publisher:r.publisher,url:detail('author').originalUrl,licence:r.publicFacts,licenceUrl:r.licenceUrl,
    originalDigests:['author','independent'].map(capture=>({capture,digest:detail(capture).sha256}))
  },reportSource:{authority:reports.source.authority,retrievedUtcDate:reports.source.retrievedUtcDate}});
  assert.equal(detail('author').originalUrl,detail('independent').originalUrl);
  assert.notEqual(detail('author').sha256,detail('independent').sha256);
  assert.deepEqual(runtime.visitsAsListed.map(x=>x.visitDate),['2025-03-25','2024-03-29']);
  assert.deepEqual(runtime.visitsAsListed.map(x=>[
    x.report.reportDateAsPrinted,x.report.datePrefixOnAttachmentLabel,x.report.publicPostingDate
  ]),[['2025-04-24','2025-04-29',null],['2024-04-22','2024-04-22',null]]);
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
