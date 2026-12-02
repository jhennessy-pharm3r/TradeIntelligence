import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
const read=p=>readFileSync(new URL(p,import.meta.url));
const folder='../lanes/g-2011-13-filed-fei/';

test('archive readout is an exact field allowlist of the independently reviewed original-replay receipt',()=>{
  const raw=read(folder+'receipt.json');
  assert.equal(createHash('sha256').update(raw).digest('hex'),'e6203d89263160fb1491fe71e34904d1fc832bc86356b773dad473c2c9c649a3');
  const r=JSON.parse(raw),a=r.archive,c=r.control_only;
  assert.equal(r.source_rows_total,129639);
  assert.equal(r.unique_source_keys,r.source_rows_total);
  assert.equal(r.rejected_source_rows,0);
  assert.deepEqual(Object.entries(r.source_rows_by_refusal_year),[['2011',84752],['2012',23413],['2013',21474]]);
  assert.equal(r.new_refusal_observations,0);
  assert.equal(c.readmitted,false);
  assert.deepEqual(r.target_results.map(t=>t.fei),['3001573851','3003943960']);
  for(const t of r.target_results){
    assert.equal(t.historical_refusal_address_join,'not_evaluated_no_exact_pair');
    assert.deepEqual(Object.keys(t.report_rows_by_refusal_year),['2011','2012','2013']);
    for(const year of Object.values(t.report_rows_by_refusal_year))assert.deepEqual(year,{
      exact_fei_name:0,same_fei_different_name:0,same_name_different_fei:0,same_name_no_usable_fei:0});
  }
  assert.deepEqual(JSON.parse(read(folder+'runtime.json')),{
    archive:{url:a.url,member:a.member,zipSha256:a.sha256,memberSha256:a.member_sha256,
      memberCrc32:a.member_crc32,firstRefusalDate:a.source_date_first,lastRefusalDate:a.source_date_last},
    rows:r.source_rows_total,
    years:Object.entries(r.source_rows_by_refusal_year).map(([year,rows])=>({year:Number(year),rows})),
    filed:{member:r.scope.filed_address_member,packaged:r.scope.filed_address_member_packaging_date,
      targets:r.target_results.map(t=>({fei:t.fei,name:t.name_as_filed,logicalRecord:t.registration_logical_record_with_header}))},
    control:{refusalDate:c.refusal_date,dataRow:c.data_row,physicalLine:c.physical_line_at_end},
  });
});

test('archive disclosure does not readmit the existing control or enter the canonical release',()=>{
  const release=read('../public/data/release.json');
  assert.equal(createHash('sha256').update(release).digest('hex'),'ac39e06fb10e47ce14a5e444659dcc628f0b8eaf7f5fbfc928a5ae39bda4a644');
  const {claims,sources}=JSON.parse(release);
  assert.equal(claims.length,110);
  assert.equal(sources.length,40);
  const controls=claims.filter(c=>c.id==='fda-refusal-line-ee838b169652dd678ca0');
  assert.equal(controls.length,1);
  assert.equal(controls[0].locator,'REFUSAL_ENTRY_2011_2013.csv, data row 97576 (line 97577 at end of record)');
  assert.equal(claims.filter(c=>c.grain==='FDA refusal line').length,2);
});

test('2002–2006 disclosure is a separate minimal projection of the landed original screen',()=>{
  const earlier='../lanes/g-2002-06-filed-fei/';
  const raw=read(earlier+'receipt.json');
  assert.equal(createHash('sha256').update(raw).digest('hex'),'a14f6a4d2f98549c483dd6a9b06593848b93b2e12ffe0edb81736d5012d55c06');
  const r=JSON.parse(raw),a=r.archive;
  assert.equal(r.unique_source_lines,91411);
  assert.equal(r.new_refusal_records,0);
  assert.equal(r.scope.country_filter,null);
  assert.deepEqual(r.target_results.map(x=>x.fei),['2245451','3001573851']);
  assert.deepEqual(Object.entries(r.source_lines_by_refusal_year),[['2002',16989],['2003',17611],
    ['2004',20262],['2005',19763],['2006',16786]]);
  for(const t of r.target_results){
    assert.equal(t.historical_address_join,'not_evaluated_no_exact_pair');
    assert.equal(Object.values(t.results_by_refusal_year).length,5);
    for(const year of Object.values(t.results_by_refusal_year))assert.deepEqual(year,{
      exact_pair:0,same_fei_other_name:0,same_name_other_fei:0,same_name_no_usable_fei:0});
  }
  const model=JSON.parse(read(earlier+'runtime.json'));
  assert.deepEqual(model,{
    archive:{url:a.url,member:a.member,zipSha256:a.zip_sha256,memberSha256:a.member_sha256,
      memberCrc32:a.member_crc32,firstRefusalDate:a.earliest_refusal_date,lastRefusalDate:a.latest_refusal_date},
    rows:r.unique_source_lines,
    years:Object.entries(r.source_lines_by_refusal_year).map(([year,rows])=>({year:Number(year),rows})),
    filed:{member:r.scope.filed_member,packaged:r.scope.filed_member_packaging_date,
      targets:r.target_results.map(t=>({fei:t.fei,name:t.name_as_filed,logicalRecord:t.filed_address_logical_record_with_header}))},
  });
  const later=JSON.parse(read(folder+'runtime.json'));
  assert.notEqual(model.archive.zipSha256,later.archive.zipSha256);
  assert.equal(later.control.refusalDate,'2012-07-13');
  assert.ok(!('control' in model));
});

test('2007–2010 shows only exact period provenance and its unusable-FEI limit',()=>{
  const middle='../lanes/g-2007-10-filed-fei/';
  const raw=read(middle+'receipt.json');
  assert.equal(createHash('sha256').update(raw).digest('hex'),'7b8b8ae679c094d223fc2bd43228ca8f8255cd63d459a395d6ae6be65760785e');
  const r=JSON.parse(raw),a=r.archive;
  assert.equal(r.unique_source_lines,68110);
  assert.equal(r.new_refusal_records,0);
  assert.equal(r.scope.country_filter,null);
  assert.deepEqual(r.target_results.map(x=>x.fei),['2245451','3001573851']);
  const years=Object.entries(r.field_coverage_by_refusal_year);
  assert.deepEqual(years.map(([year,y])=>[year,y.source_rows,y.unusable_fei]),
    [['2007',16263,30],['2008',16716,69],['2009',16578,180],['2010',18553,177]]);
  assert.equal(years.reduce((n,[,y])=>n+y.source_rows,0),68110);
  assert.equal(years.reduce((n,[,y])=>n+y.unusable_fei,0),456);
  assert.equal(r.field_coverage_totals.unusable_fei,456);
  for(const t of r.target_results){
    assert.equal(t.historical_address_join,'not_evaluated_no_exact_pair');
    assert.deepEqual(Object.keys(t.results_by_refusal_year),years.map(([year])=>year));
    for(const year of Object.values(t.results_by_refusal_year))assert.deepEqual(year,{
      exact_pair:0,same_fei_other_name:0,same_name_other_fei:0,same_name_no_usable_fei:0});
  }
  assert.deepEqual(JSON.parse(read(middle+'runtime.json')),{
    archive:{url:a.url,member:a.member,zipSha256:a.zip_sha256,memberSha256:a.member_sha256,
      memberCrc32:a.member_crc32,firstRefusalDate:a.earliest_refusal_date,lastRefusalDate:a.latest_refusal_date},
    rows:r.unique_source_lines,
    years:years.map(([year,y])=>({year:Number(year),rows:y.source_rows})),
    filed:{member:r.scope.filed_anchor_member,packaged:r.scope.filed_anchor_member_packaging_date,
      targets:r.target_results.map(t=>({fei:t.fei,name:t.name_as_filed,logicalRecord:t.filed_address_logical_record_with_header}))},
    unusableManufacturerFei:r.field_coverage_totals.unusable_fei,
  });
});

test('2024 to October 23, 2026 is a separate fixed-file projection with no control row fields',()=>{
  const dir='../lanes/g-2024-fixed-filed-fei/';
  const raw=read(dir+'receipt.json');
  assert.equal(createHash('sha256').update(raw).digest('hex'),'ef2338672c6db57c27837d4d496e186a6a9cddf22fb253ef265885a3af58ade3');
  const r=JSON.parse(raw),a=r.archive,c=r.control_only;
  assert.equal(r.source_rows,103953);
  assert.equal(r.unique_source_line_keys,r.source_rows);
  assert.equal(r.duplicate_source_keys,0);
  assert.equal(r.unusable_fei_rows,0);
  assert.equal(r.new_refusal_records,0);
  assert.equal(r.scope.country_filter,null);
  assert.deepEqual([a.earliest_refusal_date,a.latest_refusal_date],['2024-01-02','2026-10-23']);
  const years=Object.entries(r.field_coverage_by_refusal_year).map(([year,y])=>({year:Number(year),rows:y.source_rows}));
  assert.deepEqual(years,[{year:2024,rows:23356},{year:2025,rows:36450},{year:2026,rows:44147}]);
  assert.equal(years.reduce((n,y)=>n+y.rows,0),103953);
  assert.deepEqual(r.target_results.map(t=>t.fei),['2245451','3001573851']);
  for(const t of r.target_results){
    assert.equal(t.historical_address_join,'not_evaluated_no_exact_pair');
    assert.deepEqual(Object.keys(t.results_by_refusal_year),['2024','2025','2026']);
    for(const year of Object.values(t.results_by_refusal_year))assert.deepEqual(year,{
      exact_pair:0,same_fei_other_name:0,same_name_other_fei:0,same_name_no_usable_fei:0});
  }
  assert.ok(c.separate_from_cohort);
  assert.equal(c.readmitted,false);
  assert.deepEqual(JSON.parse(read(dir+'runtime.json')),{
    archive:{url:a.url,member:a.member,zipSha256:a.zip_sha256,memberSha256:a.member_sha256,
      memberCrc32:a.member_crc32,firstRefusalDate:a.earliest_refusal_date,lastRefusalDate:a.latest_refusal_date},
    rows:r.unique_source_line_keys,years,
    filed:{member:r.scope.filed_anchor_member,packaged:r.scope.filed_anchor_member_packaging_date,
      targets:r.target_results.map(t=>({fei:t.fei,name:t.name_as_filed,logicalRecord:t.filed_address_logical_record_with_header}))},
    duplicateKeys:0,unusableFeiRows:0,previouslyPublishedIrishControl:true,
  });
});
