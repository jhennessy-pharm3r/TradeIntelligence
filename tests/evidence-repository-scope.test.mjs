import test from 'node:test';
import assert from 'node:assert/strict';
import {carryEvidenceRepositoryScope,emptyEvidenceRepositoryScope,evidenceRepositoryReceipt,filterEvidenceRepositoryClaims,
  readEvidenceRepositoryScope,writeEvidenceRepositoryScope} from '../src/analytics/evidence-repository-scope.ts';

import {analysisViewHref} from '../src/analytics/analytical-table.ts';

const from='at-evidence-window-from',through='at-evidence-window-through',access='at-evidence-window-access';
const root='#/evidence?';
const sources=[{id:'a',accessMethod:'original-bytes'},{id:'b',accessMethod:'official-index'},
  {id:'c',accessMethod:'first-party-record'}];
const rows=[
  {id:'day-start',date:'2024-02-01',sourceId:'a'}, {id:'day-end',date:'2024-02-29',sourceId:'b'},
  {id:'month',date:'2024-02',sourceId:'a'}, {id:'year',date:null,corporateProfile:{date:'2024'},sourceId:'b'},
  {id:'unknown',date:null,sourceId:'a'}, {id:'outcome',date:'2024-03-01',sourceId:'c'},
];
const select=hash=>filterEvidenceRepositoryClaims(rows,sources,readEvidenceRepositoryScope(hash)).map(row=>row.id);

test('inclusive recorded dates preserve uncertainty and never substitute source retrieval dates',()=>{
  assert.equal(select('#/evidence').length,rows.length);
  assert.deepEqual(select(root+from+'=2024-02-01&'+through+'=2024-02-29'),['day-start','day-end','month']);
  assert.deepEqual(select(root+from+'=2024-02-02&'+through+'=2024-02-29'),['day-end']);
  assert.deepEqual(select(root+from+'=2024-01-01&'+through+'=2024-12-31'),['day-start','day-end','month','year','outcome']);
  assert.deepEqual(select(root+access+'=original-bytes'),['day-start','month','unknown']);
  assert.deepEqual(select(root+through+'=2024-02-29&'+access+'=official-index'),['day-end']);
});
test('malformed, reverse or ambiguous Evidence scope cannot become an unrestricted result',()=>{
  for(const query of [
    from+'=2025-02-29',through+'=2024-04-31',from+'=0000-01-01',from+'=2024-2-01',
    from+'=2024-02-02&'+through+'=2024-02-01',from+'=',through,access+'=all',
    access+'=original-bytes&%61t-evidence-window-access=official-index',
    access.toUpperCase()+'=original-bytes','at-evidence-window-other=allowed',
    'country=US&country=CA','country=us','q=one&q=two','q=%00',
    from+'=%ZZ',from+'=2024-01-01?'+through+'=2025-01-01',
  ]){
    const hash=root+query;
    assert.equal(readEvidenceRepositoryScope(hash),null,query);
    assert.deepEqual(select(hash),[],query);
    assert.equal(readEvidenceRepositoryScope(carryEvidenceRepositoryScope('#/evidence?at-view=sources',hash)),null,query);
  }
});
test('writing and drilling preserve independent Evidence controls, clearing only owned facets and stale page numbers',()=>{
  const initial=root+'q=synthetic%20query&country=US&at-view=sources&at-evidence-sources-page=3';
  const edited=writeEvidenceRepositoryScope(initial,{from:'2024-02-01',through:'2024-02-29',access:'original-bytes'});
  assert.equal(edited,root+'q=synthetic%20query&country=US&at-view=sources&'+from+'=2024-02-01&'+through+'=2024-02-29&'+access+'=original-bytes');
  assert.deepEqual(evidenceRepositoryReceipt(edited),
    {recorded_date_from:'2024-02-01',recorded_date_through:'2024-02-29',source_access_method:'original-bytes'});
  assert.equal(evidenceRepositoryReceipt(initial),undefined);
  assert.equal(writeEvidenceRepositoryScope(edited,emptyEvidenceRepositoryScope),root+'q=synthetic%20query&country=US&at-view=sources');
  assert.equal(carryEvidenceRepositoryScope('#/organization',edited),'#/organization');
  assert.deepEqual(readEvidenceRepositoryScope(carryEvidenceRepositoryScope('#/evidence?record=test',edited)),readEvidenceRepositoryScope(edited));
  assert.equal(writeEvidenceRepositoryScope(root+from+'=bad',emptyEvidenceRepositoryScope),null);
});

test('legacy Evidence bookmarks remain scoped and fixed table actions cannot clear invalid scope',()=>{
  const legacy='#evidence?country=US&'+from+'=2024-02-01';
  assert.equal(readEvidenceRepositoryScope(legacy)?.from,'2024-02-01');
  assert.equal(carryEvidenceRepositoryScope('#/evidence?country=US&at-view=sources',legacy),
    '#/evidence?country=US&at-view=sources&'+from+'=2024-02-01');
  const view={search:'synthetic',sort:null,filters:{},page:1,pageSize:25,visible:[]};
  for(const hash of ['#/evidence?at-view=coverage?'+from+'=bad','#evidence?at-view=held&junk','#evidence?'+from+'=2025-02-29']){
    assert.equal(readEvidenceRepositoryScope(hash),null);
    assert.equal(readEvidenceRepositoryScope(carryEvidenceRepositoryScope('#/evidence?at-view=sources',hash)),null);
    const table=analysisViewHref(hash,'evidence-coverage-gaps',view,[]);
    assert.match(table,/at-evidence-window-invalid=1/);
    assert.equal(readEvidenceRepositoryScope(table),null);
  }
  assert.equal(analysisViewHref('#/organization','review',view,[]),'#/organization?at-review-search=synthetic');
});
