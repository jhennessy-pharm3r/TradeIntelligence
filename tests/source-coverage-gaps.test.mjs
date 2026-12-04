import assert from 'node:assert/strict';
import test from 'node:test';
import release from '../public/data/release.json' with {type:'json'};
import {sourceCoverageGaps,sourceCoverageGapRows,readSelectedCoverageGap} from '../src/analytics/source-coverage-gaps.ts';
import {evidenceViewHref,readEvidenceView} from '../src/analytics/evidence-register.ts';
import {analyticalExport,analyticalCsv} from '../src/analytics/analytical-table.ts';

const route={page:'evidence',q:'private global phrase',jurisdiction:'US',record:''};
const local='#/evidence?at-view=coverage&at-evidence-coverage-gaps-search=Singapore';
const scope={cohort:'supporting',grain:'Reviewed administrative register cohort',releaseId:release.releaseId,context:{pageFiltersApplied:false},limit:'Not market coverage'};
const cols=[{key:'jurisdiction',label:'Jurisdiction'},{key:'records_assessed',label:'Source rows assessed'},{key:'admitted',label:'Admitted in this review'}];
const view={search:'private local phrase',filters:{},visible:cols.map(c=>c.key),page:1,pageSize:25,sort:null};
const makeRows=()=>sourceCoverageGapRows(id=>evidenceViewHref(route,local,'coverage',id));

test('preserves separate grain, fixed receipt date, null vs known zero, and canonical pool',()=>{
  const rows=makeRows();
  assert.deepEqual(sourceCoverageGaps.map(x=>[x.receipt,x.reviewedOn]),[
    ['7351981522','2026-12-02'],['7353198856','2026-12-02'],['7351593603','2026-12-02'],
  ]);
  assert.deepEqual(rows.map(x=>[x.cells.jurisdiction,x.cells.records_assessed,x.cells.admitted]),[
    ['Singapore',20860,0],['Hong Kong',null,0],['South Korea',null,0],
  ]);
  assert.equal(release.sources.length,50);
  assert.equal(release.claims.length,122);
  for(const r of rows){
    assert(!release.claims.some(c=>c.id===r.id));
    assert(!release.sources.some(s=>s.id===r.id));
    assert.equal(readSelectedCoverageGap(r.detail.href),r.id);
    assert.equal(readEvidenceView(r.detail.href),'coverage');
  }
  assert.equal(readSelectedCoverageGap(rows[0].detail.href+'&at-coverage-gap='+rows[0].id),'');
  assert.equal(readSelectedCoverageGap('#/evidence?at-coverage-gap=nonexistent'),'');
  assert.match(evidenceViewHref(route,rows[0].detail.href,'coverage'),/at-evidence-coverage-gaps-search=Singapore/);
  assert.doesNotMatch(evidenceViewHref(route,rows[0].detail.href,'held'),/at-coverage-gap=|at-evidence-coverage-gaps-search=/);
});

test('optional CSV/JSON contains no analyst searches and only edition-bound detail routes',()=>{
  const dataset='evidence-coverage-gaps',rows=makeRows();
  const out=analyticalExport(dataset,scope,view,cols,rows);
  assert.equal(out.row_count,3);assert.equal(out.cohort,'supporting');
  assert.equal(out.filters.tableSearchApplied,true);
  const json=JSON.stringify(out), csv=analyticalCsv(out);
  for(const content of [json,csv])assert.doesNotMatch(content,/private|country=|at-evidence-coverage-gaps-search=/i);
  for(const [i,row] of out.rows.entries())assert.equal(row.detail_route,'#/evidence?at-view=coverage&at-coverage-gap='+rows[i].id);
  assert.deepEqual(out.rows.map(x=>x.values.records_assessed),[20860,null,null]);
  assert.match(csv,/"Singapore","20860","0"/);
  assert.match(csv,/"Hong Kong","","0"/);
  const tried=(href,id=rows[0].id,collection=dataset,cohort='supporting')=>
    analyticalExport(collection,{...scope,cohort},view,cols,[{...rows[0],id,detail:{href}}]).rows[0].detail_route;
  const real=rows[0].detail.href;
  assert.equal(tried(real,rows[1].id),null);
  assert.equal(tried(real,rows[0].id,'untrusted'),null);
  assert.equal(tried(real,rows[0].id,dataset,'canonical'),null);
  assert.equal(tried(real.replace('#/evidence','#/products')),null);
  assert.equal(tried(real+'&at-coverage-gap='+rows[0].id),null);
  assert.equal(tried(real+'&at-view=coverage'),null);
  assert.equal(tried(real+'&record=other'),null);
});
