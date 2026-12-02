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
  const earlier=selected+'&refusalPeriod=2014-2018';
  const paths={backHref:base,openHref:selected,earlierHref:earlier};
  assert.deepEqual(deRefusalReportScope(base),{view:'entry',...paths});
  assert.deepEqual(deRefusalReportScope(selected),{view:'open',period:'2019-2023',...paths});
  assert.deepEqual(deRefusalReportScope(earlier),{view:'open',period:'2014-2018',...paths});
  assert.equal(deRefusalReportScope('#/trade?refusalReport=DE').view,'open');
  assert.deepEqual(deRefusalReportScope('#/trade?refusalReport=DE&refusalPeriod=2014-2018'),{
    view:'open',period:'2014-2018',backHref:'#/trade',openHref:'#/trade?refusalReport=DE',
    earlierHref:'#/trade?refusalReport=DE&refusalPeriod=2014-2018',
  });
  for(const x of [base+'&refusalReport=FR',selected+'&refusalReport=DE',base+'&refusalReport=de',base+'&refusalReport=',
    base+'&refusalPeriod=2014-2018',selected+'&refusalPeriod=2019-2023',
    earlier+'&refusalPeriod=2014-2018',selected+'&refusalPeriod=',selected+'&refusalPeriod=2014–2018',
  ]){
    assert.equal(deRefusalReportScope(x).view,'unavailable');
  }
  for(const x of [
    '#/organization?country=US&refusalReport=DE','#/evidence?country=US&refusalReport=DE',
    '#/trade?country=DE&refusalReport=DE','#/trade?country=US&country=DE&refusalReport=DE',
    selected+'&record=fda-refusal-line-ca5a98fe036e92e7ea23',
  ])assert.deepEqual(deRefusalReportScope(x),{view:'hidden'});
});

test('2014–2018 runtime is a distinct minimal projection of landed #145',()=>{
  const folder=new URL('../lanes/g-de-legacy-refusals-2014-18/',import.meta.url);
  const raw=readFileSync(new URL('receipt.json',folder));
  assert.equal(createHash('sha256').update(raw).digest('hex'),'78e4379f6c40328df50598fac44d20d261998fb9b37a64c3fabae14cf4557af2');
  const r=JSON.parse(raw),c=r.positive_control,a=r.source_checks.advertised_archive;
  assert.deepEqual(r.counts,{
    attempted:60,reconciled:60,screened_report_rows:2360,exact_matches_in_screened_rows:0,
    same_fei_different_name_in_screened_rows:0,unknown:0,
  });
  assert.equal(c.matched_exact_key_fei_name,44);
  assert.equal(c.legacy_only_keys+c.zip_only_keys+c.shared_key_identity_differences,0);
  assert.deepEqual(JSON.parse(readFileSync(new URL('runtime.json',folder))),{
    schema:'g-de-legacy-refusals-ui-1',captureDate:r.captured_on,firstMonth:r.scope.first_month,lastMonth:r.scope.last_month,
    target:{fei:r.scope.target_exact_fei,name:r.scope.target_exact_reported_name},country:r.scope.country_selection,
    months:r.counts.reconciled,attempted:r.counts.attempted,lines:r.counts.screened_report_rows,
    exactMatches:r.counts.exact_matches_in_screened_rows,
    years:Object.entries(r.years).map(([year,y])=>({year:Number(year),months:y.reconciled,lines:y.screened_report_rows})),
    report:{url:r.source_checks.legacy_intro.url,sha256:r.source_checks.legacy_intro.sha256},
    missingArchive:{file:a.url.split('/').at(-1),status:a.http_status,responseBytes:a.bytes,responseSha256:a.sha256},
    control:{month:c.legacy_report.period,lines:c.matched_exact_key_fei_name,zipUrl:c.zip.url,member:c.zip.member,
      zipSha256:c.zip.sha256,memberCrc32:c.zip.member_crc32},
  });
  const later=JSON.parse(read('runtime.json'));
  assert.equal(later.firstMonth,'2019-01');
  assert.equal(r.scope.last_month,'2018-12');
  assert.notEqual(c.zip.sha256,later.control.zipSha256);
});
