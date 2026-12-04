import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {evidenceExportCsv,evidenceExportJson,evidenceExportRows} from '../src/evidence-export.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {ukStagoAdministrativeIndex,ukStagoEvidence,ukStagoEvidenceMode} from '../src/uk-stago-company-register.ts';

const load=path=>readFileSync(new URL(path,import.meta.url));
const bytes=load('../lanes/b-c-i-uk-stago-register/receipt.json');
const source=JSON.parse(bytes);
const runtime=JSON.parse(load('../lanes/b-c-i-uk-stago-reader/runtime.json'));
const release=validateRelease(JSON.parse(load('../public/data/release.json')));
const route=parseRoute('#/organization?country=GB');

test('UK runtime projection contains exactly the independently reviewed Companies House facts and originals',()=>{
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'bb982abaee5169022a78953cadf9911b5d138056d7f14fc1a3ae7b5c7c7861af');
  const {jurisdiction,issuer,companyOverview,incorporationIndex,incorporationCertificate,provenance,rights}=source;
  assert.deepEqual(runtime,{jurisdiction,issuer,companyOverview,incorporationIndex,incorporationCertificate,provenance,rights});
  assert.deepEqual(ukStagoEvidence(route),runtime);
  assert.equal(companyOverview.companyNumber,'05335357');
  assert.equal(incorporationCertificate.companyNumberAsPrinted,'5335357');
  assert.equal(companyOverview.incorporationDate,incorporationIndex.indexRowDate);
  assert.equal(incorporationIndex.indexRowDate,incorporationCertificate.certificateDate);
  assert.equal(provenance.length,3);
  assert.ok(provenance.every(p=>p.access==='original-bytes'&&p.retrievalStartedUtc.length===2));
  assert.ok(!release.sources.some(s=>provenance.some(p=>s.url===p.url)));
});

test('UK literal filters and scope cannot create canonical records or a partner, site or FEI result',()=>{
  for(const wrong of [{jurisdiction:'FR'},{jurisdiction:'PK'},{jurisdiction:'US'},{page:'partners'},
    {page:'evidence'},{page:'trade'},{record:'05335357'},{record:'org-hemosonics'}]){
    assert.equal(ukStagoEvidenceMode({...route,...wrong}),'none');
    assert.equal(ukStagoEvidence({...route,...wrong}),undefined);
  }
  assert.equal(ukStagoEvidenceMode({...route,jurisdiction:''}),'entry');
  for(const q of ['Diagnostica Stago UK',' 05335357 ','5335357','2005-01-18','71200','Technical testing and analysis','NEWINC']){
    assert.ok(ukStagoEvidence({...route,q}),q);
  }
  for(const q of ['subsidiary','2245451','address','active','shipping','05335358']){
    assert.equal(ukStagoEvidence({...route,q}),undefined,q);
  }
  for(const q of ['05335357','5335357','2005-01-18']){
    const canonical={...route,q,page:'evidence'};
    assert.deepEqual(selectClaims(release,canonical),[]);
    assert.deepEqual(evidenceExportRows(release,canonical),[]);
  }
});

test('historical TCOAG exact keys stay separate from the 05335357 control and all published facts',async()=>{
  const {ukHistoricalStagoEvidence}=await import('../src/uk-stago-company-register.ts');
  const receipt=JSON.parse(load('../lanes/c02-tcoag-uk-historical-register/receipt.json'));
  const newRuntime=JSON.parse(load('../src/uk-tcoag-historical.runtime.json'));
  const {retrievedOnUtc,ukRegister,indexEvents,sellerReportedContext,companiesHouseReuse,secReuse}=receipt;
  assert.deepEqual(newRuntime,{retrievedOnUtc,ukRegister,indexEvents,sellerReportedContext,companiesHouseReuse,secReuse,
    officialLinks:receipt.originals.filter(x=>x.fileName!=='peer.html').map(({fileName,url,locator})=>({fileName,url,locator}))});
  assert.doesNotMatch(JSON.stringify(newRuntime),/exv10wc|sha256|address|postcode|\.pdf/i);
  for(const q of ['04524238','TCOAG UK LIMITED','TRINITY BIOTECH (UK SALES) LIMITED']){
    const found=ukHistoricalStagoEvidence({...route,q});
    assert.equal(found.ukRegister.companyNumber,'04524238');
    assert.equal(found.ukRegister.dissolvedOn,'2013-12-24');
    assert.equal(found.sellerReportedContext.exactUKShareTransferOrLegalClosingDate,null);
    assert.equal(found.sellerReportedContext.exactUKBuyerIdentifier,null);
    assert.equal(ukStagoEvidence({...route,q}),undefined);
    for(const page of ['organization','evidence']){
      assert.deepEqual(selectClaims(release,{...route,page,q}),[]);
      assert.deepEqual(evidenceExportRows(release,{...route,page,q}),[]);
    }
  }
  for(const q of ['', '05335357','4524238','0452423','TCOAG','2010-04-30','2010-06-09','2245451'])
    assert.equal(ukHistoricalStagoEvidence({...route,q}),undefined,q);
  for(const x of [{jurisdiction:'US'},{jurisdiction:''},{record:'04524238'},{page:'evidence'},{page:'partners'}])
    assert.equal(ukHistoricalStagoEvidence({...route,q:'04524238',...x}),undefined);
});

test('UK filing reader projects only bounded, separate Companies House date facts, never a company relation or canonical row',()=>{
  const receipt=JSON.parse(load('../lanes/c02-uk-stago-index-events/receipt.json'));
  const filing=JSON.parse(load('../src/uk-stago-administrative-index.runtime.json'));
  const {capturedOnUtc,publisher,companyNumber,companyNameAsIndexed,selectedAdministrativeFilingRows,original,coverage}=receipt;
  assert.equal(companyNumber,'05335357');
  assert.equal(companyNameAsIndexed,'DIAGNOSTICA STAGO UK LTD');
  assert.equal(coverage.filingBodiesVerified,0);
  assert.equal(coverage.selectedRows,3);
  assert.deepEqual(filing,{
    capturedOnUtc,publisher,companyNumber,companyNameAsIndexed,rows:selectedAdministrativeFilingRows,
    evidence:{sha256:original.sha256,locator:original.locator},
  });
  assert.deepEqual(filing.rows.map(r=>[r.indexDataRow,r.formCode,r.filingDateAsIndexed,r.distinctDateAsDescribed]),[
    [1,'CS01','2026-08-28','2026-01-17'],
    [7,'CS01','2026-01-23','2026-01-18'],
    [18,'SH01','2022-01-25','2021-12-20'],
  ]);
  for(const q of ['', '05335357', 'DIAGNOSTICA STAGO UK LTD'])assert.deepEqual(ukStagoAdministrativeIndex({...route,q}),filing);
  for(const q of ['04524238','TCOAG UK LIMITED','05335358','CS01','SH01','2026-01-17','2026-01-18'])
    assert.equal(ukStagoAdministrativeIndex({...route,q}),undefined);
  for(const patch of [
    {jurisdiction:''},{jurisdiction:'FR'},{page:'evidence'},{page:'partners'},{record:'05335357'},{record:'org-tcoag-ie'},
  ])assert.equal(ukStagoAdministrativeIndex({...route,q:'05335357',...patch}),undefined);
  const canonical=evidenceExportRows(release,{page:'evidence',q:'',jurisdiction:'',record:''});
  for(const payload of [JSON.stringify(release),evidenceExportCsv(canonical),evidenceExportJson(release.releaseId,canonical)]){
    assert.ok(!payload.includes(original.sha256));
    assert.ok(!payload.includes(original.url));
    assert.ok(!payload.includes('confirmation-statement date reported by the index'));
  }
});
