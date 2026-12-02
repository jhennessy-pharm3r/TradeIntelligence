import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ft900ContextScope} from '../src/ft900-context-scope.ts';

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
