import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {lemgoGleifReporting} from '../src/lemgo-gleif-reporting.ts';
import {evidenceExportCsv,evidenceExportJson,evidenceExportRows} from '../src/evidence-export.ts';
import {validateRelease} from '../src/model.ts';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const receipt=load('../lanes/c02-de-lemgo-legal-history/receipt.json');
const runtime=load('../src/lemgo-gleif-reporting.runtime.json');
const release=validateRelease(load('../public/data/release.json'));
const anchor=release.claims.find(c=>c.id==='org-tcoag-de');
const source=release.sources.find(s=>s.id===anchor.sourceId);
const route={page:'organization',q:'Tcoag',jurisdiction:'DE',record:anchor.id};

test('Lemgo projection is only the reviewed GLEIF identity key, two reporting exception codes and limited audit metadata',()=>{
  const s=receipt.source,i=receipt.gleifIdentity;
  assert.deepEqual(runtime,{
    publisher:s.publisher,capturedOnUtc:receipt.capturedOnUtc,licence:s.licence,licenceUrl:s.licenceUrl,termsUrl:s.termsUrl,
    identity:{name:i.registeredNameAsReported,lei:i.lei,registrationIdentifier:i.registrationIdentifierAsReported,authorityCode:i.authorityCode,court:i.court},
    authorityDictionaryVersion:s.authorityDictionaryVersion,
    exceptions:receipt.reportingExceptions.map(({category,reasonAsReported})=>({category,reasonAsReported})),
    originals:receipt.originals.slice(0,3).map(({url,locator,sha256},index)=>index===0?{url,locator,sha256}:{locator,sha256}),
  });
  assert.deepEqual(runtime.exceptions.map(e=>e.category),['DIRECT_ACCOUNTING_CONSOLIDATION_PARENT','ULTIMATE_ACCOUNTING_CONSOLIDATION_PARENT']);
  for(const source of receipt.reportingExceptions){
    assert.equal(source.validFromAsSupplied,null);
    assert.equal(source.validToAsSupplied,null);
    assert.equal(source.parentLegalEntityIdentifier,null);
  }
  assert.equal(receipt.parentNamesOrOwnershipResolved,false);
});

test('only the exact German subsidiary directory detail can render Lemgo reporting context',()=>{
  assert.deepEqual(lemgoGleifReporting(route,anchor,source),runtime);
  assert.deepEqual(lemgoGleifReporting({...route,jurisdiction:''},anchor,source),runtime);
  assert.deepEqual(lemgoGleifReporting({...route,q:''},anchor,source),runtime);
  for(const candidateRoute of [
    {...route,page:'evidence'},{...route,page:'overview'},{...route,page:'partners'},{...route,page:'trade'},
    {...route,record:'',q:'HRB 5903'},{...route,record:'',q:runtime.identity.lei},{...route,record:'stago-lemgo-site'},
    {...route,record:'fda-facility-3003943960'},{...route,record:'partner-tcoag-makes-00801'},
    {...route,record:'org-tcoag-ie'},{...route,jurisdiction:'IE'},
  ])assert.equal(lemgoGleifReporting(candidateRoute,anchor,source),undefined);
  assert.deepEqual(release.claims.filter(c=>lemgoGleifReporting({...route,record:c.id},c,release.sources.find(s=>s.id===c.sourceId))).map(c=>c.id),[anchor.id]);
  for(const change of [
    {id:'stago-lemgo-site'},{jurisdiction:'US'},{topic:'partners'},{originalId:'HRB 5903'},{date:'2026-12-04'},
    {title:'Tcoag Deutschland GmbH'},{locator:'Germany'},{corporateProfile:{...anchor.corporateProfile,kind:'group-affiliation'}},
  ])assert.equal(lemgoGleifReporting(route,{...anchor,...change},source),undefined);
  for(const change of [{url:'https://example.org/'},{id:'stago-rd'},{publisher:'GLEIF'},{sha256:'a'.repeat(64)},{rights:'reusable'}])
    assert.equal(lemgoGleifReporting(route,anchor,{...source,...change}),undefined);
});

test('the LEI evidence is absent from the unchanged canonical claims, sources and exports',()=>{
  assert.ok(!release.claims.some(c=>c.id===runtime.identity.lei||c.originalId===runtime.identity.registrationIdentifier));
  assert.ok(!release.sources.some(s=>s.url===runtime.originals[0].url));
  const rows=evidenceExportRows(release,{page:'evidence',q:'',record:'',jurisdiction:''});
  assert.equal(rows.length,release.claims.length);
  assert.equal(rows.filter(r=>r.claim_id===anchor.id).length,1);
  for(const serialized of [evidenceExportCsv(rows),evidenceExportJson(release.releaseId,rows)]){
    assert.ok(serialized.includes(anchor.id));
    for(const forbidden of [runtime.identity.lei,runtime.identity.registrationIdentifier,'NO_KNOWN_PERSON',runtime.originals[0].sha256])
      assert.ok(!serialized.includes(forbidden));
  }
});
