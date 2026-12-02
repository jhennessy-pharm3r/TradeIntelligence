import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {esBormeEvidence,esBormeMode} from '../src/es-borme-registered-office.ts';

const load=path=>readFileSync(new URL(path,import.meta.url));
const bytes=load('../lanes/b-c-j-es-borme/receipt.json');
const runtime=JSON.parse(load('../lanes/b-c-j-es-borme-reader/runtime.json'));
const release=validateRelease(JSON.parse(load('../public/data/release.json')));
const route=parseRoute('#/organization?country=ES');

test('Spain runtime projects only one reviewed correction and its two distinct notice provenances',()=>{
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'d2f85674ef289f459aa26a331b48b3ab680a4aabb3f0c9a2f8c9310ef64076cf');
  const {historicalObservation,publisher,capturedOnUtc,gazetteNotices,reuse}=JSON.parse(bytes);
  const {attribution,publisherHomepage}=reuse;
  const notices=gazetteNotices.map(({cve,issueNumber,physicalPage,printedPage,publishedOn,noticeNumber,
    entryNumber,recordedOn,bytes,sha256,documentRole,url})=>({cve,issueNumber,physicalPage,printedPage,publishedOn,
      noticeNumber,entryNumber,recordedOn,bytes,sha256,documentRole,url}));
  assert.deepEqual(runtime,{historicalObservation,publisher,capturedOnUtc,notices,attribution,publisherHomepage});
  assert.deepEqual(esBormeEvidence(route),runtime);
  assert.deepEqual(historicalObservation.correctionOf,{noticeNumber:notices[0].noticeNumber,entryNumber:notices[0].entryNumber});
  assert.deepEqual(notices.map(n=>[n.noticeNumber,n.recordedOn,n.publishedOn]),
    [['451417','2011-10-31','2011-11-15'],['4990','2011-12-22','2012-01-04']]);
  assert.ok(!release.sources.some(s=>notices.some(n=>n.url===s.url)));
});

test('Spain stays Organization-only with literal reviewed-field search, and outside the release and exports',()=>{
  assert.equal(esBormeMode({...route,jurisdiction:''}),'entry');
  for(const wrong of [{jurisdiction:'FR'},{jurisdiction:'PK'},{jurisdiction:'GB'},{page:'partners'},
    {page:'products'},{page:'trade'},{page:'evidence'},{page:'overview'},{record:'org-hemosonics'}]){
    assert.equal(esBormeMode({...route,...wrong}),'none');
    assert.equal(esBormeEvidence({...route,...wrong}),undefined);
  }
  for(const q of [' H B 414823 ','DIAGNOSTICA STAGO SL.','Torre Inbisa','451417','4990','2011-10-31',
    '2011-11-15','2011-12-22','2012-01-04','BORME-A-2012-3-08']) assert.ok(esBormeEvidence({...route,q}),q);
  for(const q of ['H B 414824','Diagnostica Stago S.L.U.','08908','Planta 17','ERNST','2245451',
    '2011-12-30','operating site','shipping']) assert.equal(esBormeEvidence({...route,q}),undefined,q);
  for(const q of ['H B 414823','451417','BORME-A-2012-3-08']){
    const canonical={...route,q,page:'evidence'};
    assert.deepEqual(selectClaims(release,canonical),[]);
    assert.deepEqual(evidenceExportRows(release,canonical),[]);
  }
});
