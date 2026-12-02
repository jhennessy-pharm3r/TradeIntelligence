import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {tcoagCroHistory} from '../src/tcoag-cro-history.ts';
import {validateRelease} from '../src/model.ts';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const receipt=load('../lanes/b-i-ie-tcoag-cro-history/receipt.json');
const runtime=load('../lanes/b-i-ie-tcoag-cro-reader/runtime.json');
const release=validateRelease(load('../public/data/release.json'));
const anchor=release.claims.find(c=>c.id==='org-tcoag-ie');
const source=release.sources.find(s=>s.id===anchor.sourceId);
const route={page:'organization',q:'Tcoag',jurisdiction:'IE',record:anchor.id};

test('runtime only projects exact CRO Gazette facts, company fields and minimum metadata',()=>{
  const p=receipt.projection,c=p.openCompanyRecord,n=receipt.sources['gazette.pdf'];
  assert.deepEqual(runtime,{
    publisher:receipt.publisher,retrievedOn:receipt.retrievedOn,
    notice:{...p.gazetteNameRegistration,url:n.url,sha256:n.sha256},
    register:{
      companyNumberAsShown:c.companyNumberAsShown,companyNameAsShown:c.companyNameAsShown,
      companyRegistrationDateField:c.companyRegistrationDateField,nameEffectiveDateField:c.nameEffectiveDateField,
      logicalRecordIncludingHeader:c.logicalRecordIncludingHeader,member:receipt.companiesMember.filename,
      memberPackagingTimeWithoutZone:receipt.companiesMember.zipMemberLocalTimestamp,
      archiveSha256:receipt.sources['companies.csv.zip'].sha256,memberSha256:receipt.companiesMember.sha256,
      catalogueUrl:receipt.rights.openDataCatalogueUrl,licenceUrl:receipt.rights.openDataLicenceUrl,attribution:receipt.rights.attribution,
    },
  });
  assert.ok(!release.claims.some(c=>c.id==='482053'||c.originalId==='482053'));
  assert.ok(!release.sources.some(s=>s.url===runtime.notice.url||s.url===runtime.register.catalogueUrl));
});

test('only the canonical Tcoag Organization record and exact source can show this separate context',()=>{
  assert.deepEqual(tcoagCroHistory(route,anchor,source),runtime);
  assert.deepEqual(tcoagCroHistory({...route,jurisdiction:''},anchor,source),runtime);
  for(const candidateRoute of [
    {...route,page:'evidence'},{...route,page:'overview'},{...route,record:''},
    {...route,record:'org-trinity-coagulation-assets'},{...route,jurisdiction:'US'},
  ])assert.equal(tcoagCroHistory(candidateRoute,anchor,source),undefined);
  const possible=release.claims.filter(c=>tcoagCroHistory({...route,record:c.id},c,release.sources.find(s=>s.id===c.sourceId)));
  assert.deepEqual(possible.map(c=>c.id),[anchor.id]);
  for(const change of [
    {id:'other'},{sourceId:'sec-trinity-2013'},{originalId:'482053'},{jurisdiction:'US'},
    {date:'2010-04-23'},{locator:'Other, 2010'},{title:'Tcoag Ireland Limited'},
    {corporateProfile:{...anchor.corporateProfile,kind:'acquisition'}},
  ])assert.equal(tcoagCroHistory(route,{...anchor,...change},source),undefined);
  for(const change of [
    {id:'sec-trinity-2013'},{url:'https://example.org/other'},{publisher:'Trinity'},{sha256:'a'.repeat(64)},
  ])assert.equal(tcoagCroHistory(route,anchor,{...source,...change}),undefined);
});
