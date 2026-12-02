import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ft900ContextScope} from '../src/ft900-context-scope.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';

const fixture=name=>JSON.parse(readFileSync(new URL('../lanes/k-i-ft900-medical-equipment/'+name,import.meta.url),'utf8'));

test('FT900 display is exactly one allowlisted historical row from the replayed official originals',()=>{
  const r=fixture('receipt.json');
  const p=r.sources.pdf,x=r.sources.xlsxZip;
  assert.deepEqual(fixture('runtime.json'),{
    item:r.row.item,releaseDate:r.release.publishedDate,statisticalMonth:r.release.statisticalMonth,
    publishers:r.publishers,releaseIds:[r.release.censusId,r.release.beaId],
    unit:r.unit,seasonallyAdjusted:r.seasonallyAdjusted,accountingBasis:r.accountingBasis,valuationBasis:r.valuationBasis,
    periods:r.row.columns,
    pdf:{url:p.url,sha256:p.sha256,exhibit:p.exhibit,part:p.part,pdfPage:p.pdfPage,printedPage:p.printedPage,section:p.section},
    xlsx:{url:x.url,sha256:x.sha256,member:x.member,memberSha256:x.memberSha256,sheet:x.sheet,cells:x.cells}
  });
  assert.equal(r.release.statisticalMonth,'2026-08');
  assert.equal(r.release.publishedDate,'2026-10-06');
  assert.deepEqual(r.row.columns.map(c=>c.value),[5645,5139,507,42265,44973,-2709]);
  assert.equal(r.row.columns[1].revisedMarkerPrinted,true);
  assert.equal(r.coverage.admittedRows,1);
});

test('only Trade list, empty search and All/US show national context; no record, search or non-US association',()=>{
  const route={page:'trade',record:'',q:'',jurisdiction:''};
  assert.equal(ft900ContextScope(route),'visible');
  assert.equal(ft900ContextScope({...route,jurisdiction:'US',q:' '}),'visible');
  for(const jurisdiction of ['FR','IE','VN','ZZ'])assert.equal(ft900ContextScope({...route,jurisdiction}),'other-jurisdiction');
  for(const q of ['medical equipment','Stago','50318','3822190030','2026-08'])assert.equal(ft900ContextScope({...route,q}),'search-active');
  for(const record of ['fda-refusal-irish','unknown-record'])assert.equal(ft900ContextScope({...route,record}),'finding-selected');
  for(const page of ['overview','evidence','organization','products','regulation','partners'])assert.equal(ft900ContextScope({...route,page}),'other-page');
});

test('September adds only one fixed historical row while preserving the earlier August vintage and collected stats',()=>{
  const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const receipt=load('../lanes/k-i-ft900-sept-2026-medical-equipment/receipt.json');
  const runtime=load('../src/ft900-sept-2026.runtime.json');
  const {measurement:m,issue:i,sources:{pdf:p,xlsxZip:x}}=receipt;
  assert.deepEqual(runtime,{
    item:m.item,releaseDate:i.publishedDate,statisticalMonth:i.statisticalMonth,publishers:receipt.publishers,
    releaseIds:[i.censusId,i.beaId],unit:m.unit,seasonallyAdjusted:m.seasonallyAdjusted,
    accountingBasis:m.accounting,valuationBasis:m.valuation,periods:receipt.columns,
    pdf:{url:p.url,sha256:p.sha256,exhibit:Number(p.exhibit),part:p.part,pdfPage:p.physicalPage,printedPage:p.printedPage,section:p.group},
    xlsx:{url:x.url,sha256:x.sha256,member:x.member,memberSha256:x.memberSha256,sheet:x.sheet,cells:x.cells},
  });
  assert.deepEqual(runtime.periods.map(p=>p.value),[5543,5643,-99,47805,50293,-2488]);
  assert.equal(runtime.periods[1].revisedMarkerPrinted,true);
  assert.equal(fixture('runtime.json').periods[0].value,5645);
  assert.notEqual(runtime.periods[0].value-runtime.periods[1].value,runtime.periods[2].value);
  const canonical=load('../public/data/release.json');
  assert.ok(!canonical.sources.some(s=>s.url===runtime.pdf.url||s.url===runtime.xlsx.url));
  assert.ok(!canonical.claims.some(c=>c.finding.includes('5,643')||c.title.includes('FT900')));
  assert.doesNotMatch(JSON.stringify(evidenceExportRows(canonical,{page:'evidence',q:'',jurisdiction:'US',record:''})),/ft900_260[89]|47,805|5,643/);
});
