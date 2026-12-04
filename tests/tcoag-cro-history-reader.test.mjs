import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {tcoagCroHistory,tcoagCroOrganizationEvidence} from '../src/tcoag-cro-history.ts';
import {evidenceExportCsv,evidenceExportJson,evidenceExportRows} from '../src/evidence-export.ts';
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

test('annual filing index projects only the exact CRO 482053 chronology, distinct dates and audit fields',()=>{
  const r=load('../lanes/c02-ie-tcoag-filing-chronology/receipt.json');
  const filing=load('../src/tcoag-cro-filing-index.runtime.json');
  assert.equal(r.coverage.exactCompanyNumbers,1);
  assert.equal(r.coverage.exactSubmissions,3);
  assert.equal(r.coverage.accountBodiesVerified,0);
  assert.equal(r.coverage.runtimeRecordsAdded,0);
  assert.equal(r.originals.length,4);
  assert.deepEqual(filing,{
    capturedOnUtc:r.capturedOnUtc,publisher:r.publisher,catalogueUrl:r.dataset,licenceUrl:r.licence,
    companyNumber:'482053',companyNameAsFiled:'TCOAG IRELAND LIMITED',
    catalogueEvidence:{locator:r.originals[0].locator,sha256:r.originals[0].sha256},
    filings:r.filingIndex.map((entry,i)=>{
      assert.equal(entry.companyNumber,'482053');
      assert.equal(entry.companyNameAsFiled,'TCOAG IRELAND LIMITED');
      const date=asSupplied=>{
        assert.match(asSupplied,/^\d{4}-\d{2}-\d{2}T00:00:00$/);
        return asSupplied.slice(0,10);
      };
      return {
        yearLabel:entry.resourceYearLabel,resourceId:entry.resourceId,submissionNumber:entry.submissionNumber,
        accountsTo:date(entry.accountsToAsSupplied),submissionEffective:date(entry.submissionEffectiveAsSupplied),
        submissionReceived:date(entry.submissionReceivedAsSupplied),
        locator:r.originals[i+1].locator,sha256:r.originals[i+1].sha256,
      };
    }),
  });
  assert.deepEqual(tcoagCroOrganizationEvidence(route,anchor,source),{history:runtime,filing});
  assert.deepEqual(tcoagCroOrganizationEvidence({...route,q:'',jurisdiction:''},anchor,source),{history:runtime,filing});
  for(const candidateRoute of [
    {...route,page:'evidence'}, {...route,page:'overview'}, {...route,jurisdiction:'GB'},
    {...route,record:''}, {...route,record:'org-tcoag-de'}, {...route,record:'org-trinity-coagulation-assets'},
  ])assert.equal(tcoagCroOrganizationEvidence(candidateRoute,anchor,source),undefined);
  assert.equal(tcoagCroOrganizationEvidence(route,{...anchor,id:'org-tcoag-de'},source),undefined);
  assert.equal(tcoagCroOrganizationEvidence(route,anchor,{...source,id:'other'}),undefined);
  assert.deepEqual(release.claims.filter(c=>tcoagCroOrganizationEvidence({...route,record:c.id},c,release.sources.find(s=>s.id===c.sourceId))).map(c=>c.id),[anchor.id]);

  const all=evidenceExportRows(release,{page:'evidence',q:'',jurisdiction:'',record:''});
  assert.equal(all.filter(row=>row.claim_id===anchor.id).length,1);
  assert.ok(!release.sources.some(s=>s.url===filing.catalogueUrl));
  for(const payload of [JSON.stringify(release),evidenceExportCsv(all),evidenceExportJson(release.releaseId,all)]){
    for(const row of filing.filings)assert.ok(!payload.includes(row.submissionNumber));
    assert.ok(!payload.includes(filing.catalogueEvidence.sha256));
  }
});
