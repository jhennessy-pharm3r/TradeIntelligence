import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {esBormeAppointmentEvidence,esBormeEvidence,esBormeNoticeQuery} from '../src/es-borme-registered-office.ts';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const receiptBytes=readFileSync(new URL('../lanes/c02-es-borme-modern/receipt.json',import.meta.url));
const source=JSON.parse(receiptBytes);
const runtime=load('../src/es-borme-appointments.runtime.json');
const release=validateRelease(load('../public/data/release.json'));
const route=parseRoute('#/organization?country=ES');

test('Modern Spanish disclosure projects source classes, dates and locators separately from the historical office episode',()=>{
  assert.equal(createHash('sha256').update(receiptBytes).digest('hex'),
    '2e5f5fb4bbb3dcd761d93051c28fec9952775e088c768a9369cb678dcf1e9206');
  const selected=esBormeAppointmentEvidence(route);
  assert.equal(selected.exactNotice,false);
  assert.equal(selected.sheet,'H B 414823');
  assert.equal(selected.attribution,source.mandatoryAttribution);
  assert.equal(selected.publisherHomepage,source.publisherHomepage);
  assert.equal(selected.reuseTermsUrl,source.rights.url);
  assert.equal(selected.capturedOnUtc,source.capturedOnUtc);
  const allowed=['noticeNumber','cve','issue','pdfPage','printedPage','registerEntryNumber','recordedOn','publishedOn','eventClassAsFiled'];
  assert.deepEqual(runtime,{
    company:source.knownIdentity.nameAsFiled,registry:source.knownIdentity.registry,sheet:source.knownIdentity.sheetAsFiled,
    publisher:source.publisher,capturedOnUtc:source.capturedOnUtc,attribution:source.mandatoryAttribution,
    publisherHomepage:source.publisherHomepage,reuseTermsUrl:source.rights.url,
    notices:source.events.map(row=>Object.fromEntries(allowed.map(key=>[key,row[key]]))),
  });
  assert.deepEqual(selected,{...runtime,key:'full-sheet',exactNotice:false});
  assert.equal(selected.notices.length,4);
  assert.deepEqual(esBormeEvidence(route).notices.map(n=>n.noticeNumber),['451417','4990']);
  assert.equal(selected.notices.some(n=>n.noticeNumber==='451417'||n.noticeNumber==='4990'),false);
});

test('Exact Spain scope and selected qualified IDs are required; country, dates or name alone do not match',()=>{
  assert.equal(esBormeAppointmentEvidence({...route,q:' h  b 414823 '}).notices.length,4);
  for(const row of source.events){
    for(const q of [row.cve,esBormeNoticeQuery(row.noticeNumber)]){
      const result=esBormeAppointmentEvidence({...route,q});
      assert.equal(result.exactNotice,true);
      assert.equal(result.notices.length,1);
      assert.equal(result.notices[0].noticeNumber,row.noticeNumber);
      assert.equal(esBormeEvidence({...route,q}),undefined);
    }
  }
  for(const q of ['H B 414824','H B','I/A 49','529673','BORME notice 529674','BORME-A-2024-236-99','2011-11-15','2024-12-09',
    'DIAGNOSTICA STAGO SL.','Spain','Barcelona','registered office','4990']){
    assert.equal(esBormeAppointmentEvidence({...route,q}),undefined,q);
  }
  for(const wrong of [{jurisdiction:''},{jurisdiction:'FR'},{page:'evidence'},{page:'atlas'},{page:'trade'},{page:'partners'},
    {page:'products'},{record:'org-hemosonics'}]){
    for(const q of ['', 'H B 414823', 'BORME notice 529673'])
      assert.equal(esBormeAppointmentEvidence({...route,...wrong,q}),undefined);
  }
});

test('No modern Spanish notices are in canonical claims or investigation exports',()=>{
  const evidence={...route,page:'evidence'};
  for(const row of source.events){
    for(const q of [row.noticeNumber,row.cve,esBormeNoticeQuery(row.noticeNumber)]){
      assert.deepEqual(selectClaims(release,{...evidence,q}),[]);
      assert.deepEqual(evidenceExportRows(release,{...evidence,q}),[]);
    }
    assert.ok(!release.sources.some(s=>s.url===row.url));
  }
  const unscoped=JSON.stringify(evidenceExportRows(release,parseRoute('#/evidence')));
  assert.ok(!unscoped.includes('BORME-A-2024-236-08'));
});
