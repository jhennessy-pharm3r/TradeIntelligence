import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {deRefusalReportScope} from '../src/de-refusal-report-nav.ts';

const read=(filename)=>readFileSync(new URL('../lanes/g-de-legacy-refusals/'+filename,import.meta.url));
test('static runtime projection is derived only from exact reviewed #134 response receipt',()=>{
  const raw=read('receipt.json');
  assert.equal(createHash('sha256').update(raw).digest('hex'),'b2ed8b5379c62762095695dfbbf2be8baec5d1ede8a1c192dd9b00d219537cec');
  const r=JSON.parse(raw), c=r.positive_control, a=r.source_checks.advertised_archive;
  assert.deepEqual(r.counts,{
    attempted:60,reconciled:60,report_rows_checked:1752,same_fei_different_name_rows_not_matched:0,
    scoped_exact_report_line_matches:0,unknown:0,
  });
  assert.equal(c.matched_exact_key_fei_name,42);
  assert.equal(c.legacy_only_keys+c.zip_only_keys+c.shared_key_identity_differences,0);
  const years=Array.from({length:5},(_,offset)=>{
    const year=2019+offset;
    const bins=r.report_bins.filter(b=>b.period.startsWith(String(year)));
    return {year,months:bins.filter(b=>b.rows_checked!==null).length,lines:bins.reduce((sum,b)=>sum+b.rows_checked,0)};
  });
  assert.deepEqual(JSON.parse(read('runtime.json')),{
    schema:'g-de-legacy-refusals-ui-1',captureDate:r.captured_on,firstMonth:r.scope.first_month,lastMonth:r.scope.last_month,
    target:{fei:r.scope.target_exact_fei,name:r.scope.target_exact_reported_name},country:r.scope.country_selection,
    months:r.counts.reconciled,attempted:r.counts.attempted,lines:r.counts.report_rows_checked,
    exactMatches:r.counts.scoped_exact_report_line_matches,years,
    report:{url:r.source_checks.legacy_intro.url,sha256:r.source_checks.legacy_intro.sha256},
    missingArchive:{file:a.url.split('/').at(-1),status:a.http_status,responseBytes:a.bytes,responseSha256:a.sha256},
    control:{month:c.report.period,lines:c.matched_exact_key_fei_name,zipUrl:c.official_zip.url,member:c.official_zip.member,
      zipSha256:c.official_zip.sha256,memberCrc32:c.official_zip.member_crc32},
  });
});

test('the selector is exact, distinct from evidence jurisdiction and is not a canonical record',()=>{
  const base='#/trade?q=Tcoag&country=US';
  const selected=base+'&refusalReport=DE';
  assert.deepEqual(deRefusalReportScope(base),{view:'entry',backHref:base,openHref:selected});
  assert.deepEqual(deRefusalReportScope(selected),{view:'open',backHref:base,openHref:selected});
  assert.equal(deRefusalReportScope('#/trade?refusalReport=DE').view,'open');
  for(const x of [base+'&refusalReport=FR',selected+'&refusalReport=DE',base+'&refusalReport=de',base+'&refusalReport=']){
    assert.equal(deRefusalReportScope(x).view,'unavailable');
  }
  for(const x of [
    '#/organization?country=US&refusalReport=DE','#/evidence?country=US&refusalReport=DE',
    '#/trade?country=DE&refusalReport=DE','#/trade?country=US&country=DE&refusalReport=DE',
    selected+'&record=fda-refusal-line-ca5a98fe036e92e7ea23',
  ])assert.deepEqual(deRefusalReportScope(x),{view:'hidden'});
});
