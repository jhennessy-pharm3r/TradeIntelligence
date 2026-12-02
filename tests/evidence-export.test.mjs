import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {csvCell,EVIDENCE_EXPORT_FIELDS,evidenceExportCsv,evidenceExportJson,evidenceExportRows} from '../src/evidence-export.ts';

const load=()=>validateRelease(JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url))));
const route=hash=>parseRoute(hash);

test('export is the same validated findings in scope and order, even with a selected record',()=>{
  const release=load();
  const scoped=route('#/evidence?q=00801&country=VN&record=not-a-selection-filter');
  const original=selectClaims(release,scoped);
  const rows=evidenceExportRows(release,scoped);
  assert.ok(original.length>1 && original.length<release.claims.length);
  assert.deepEqual(rows.map(row=>row.claim_id),original.map(claim=>claim.id));
  assert.deepEqual(evidenceExportRows(release,scoped),evidenceExportRows(release,{...scoped,record:''}));
  assert.deepEqual(evidenceExportRows(release,{...scoped,page:'trade'}),[]);
  for(const row of rows){
    const claim=original.find(c=>c.id===row.claim_id);
    const source=release.sources.find(s=>s.id===claim.sourceId);
    assert.deepEqual(Object.keys(row),[...EVIDENCE_EXPORT_FIELDS]);
    assert.equal(row.source_locator,claim.locator);
    assert.equal(row.source_id,source.id);
    assert.equal(row.source_publisher,source.publisher);
    assert.equal(row.source_access_method,source.accessMethod);
    assert.equal(row.source_url,source.url);
    assert.deepEqual(route(row.evidence_route),{page:'evidence',q:'',jurisdiction:'VN',record:row.claim_id});
  }
  assert.equal(evidenceExportCsv(rows),evidenceExportCsv(evidenceExportRows(release,scoped)));
});

test('the explicit export field allowlist excludes text, source extras, reader payloads and private-entered search',()=>{
  const release=load();
  const rows=evidenceExportRows(release,route('#/evidence'));
  assert.equal(rows.length,release.claims.length);
  const deliberatelyExtra={...rows[0],finding:'EXCLUDED_FIELD',privateDetails:'EXCLUDED_FIELD',sources:['EXCLUDED_FIELD']};
  const json=JSON.parse(evidenceExportJson(release.releaseId,[deliberatelyExtra]));
  assert.deepEqual(json,{schema_version:'1',release_id:release.releaseId,row_count:1,rows:[rows[0]]});
  assert(!evidenceExportCsv([deliberatelyExtra]).includes('EXCLUDED_FIELD'));
  assert(!JSON.stringify(rows).includes('shipmentRowsInRelease'));
  assert(!JSON.stringify(rows).includes('validFrom'));
  assert(evidenceExportRows(release,route('#/evidence?q=private%40example.invalid')).length===0);
  assert.equal(evidenceExportJson(release.releaseId,[]),evidenceExportJson(release.releaseId,evidenceExportRows(release,route('#/evidence?q=Z_NO_MATCH_536'))));
  assert.equal(evidenceExportCsv([]).split('\r\n').length,2);
});

test('unknown jurisdiction/date are null, explicit year/month/day precision stays intact, never inferred from source date',()=>{
  const rows=evidenceExportRows(load(),route('#/evidence'));
  const by=id=>rows.find(row=>row.claim_id===id);
  const pick=(r)=>[r.jurisdiction,r.documented_date,r.date_precision,r.date_basis];
  const undecided=rows.find(x=>x.jurisdiction===null&&x.documented_date===null);
  assert.deepEqual(pick(undecided),[null,null,null,null]);
  assert.deepEqual(pick(by('org-tr-albio-subsidiary-2017')),['TR','2017-12','month','corporate-documented-date']);
  assert.deepEqual(pick(by('org-tr-direct-operations-2016')),['TR','2016','year','corporate-documented-date']);
  assert.deepEqual(pick(by('fda-refusal-line-ca5a98fe036e92e7ea23')),['US','2026-04-21','day','record-date']);
  const csv=evidenceExportCsv([undecided]).split('\r\n')[1];
  assert(csv.includes(',"","","","",'));
});

test('CSV quotes every cell, doubles internal quotes and guards formula-style prefixes and leading control characters',()=>{
  for(const dangerous of ['=1+1','+1','-7','@some','  =formula','\u200b @value','\tplain','\rleading','\nleading','＝fullwidth']){
    assert.equal(csvCell(dangerous),`"'${dangerous}"`);
  }
  assert.equal(csvCell('FDA "A", page\n2'),'"FDA ""A"", page\n2"');
  assert.equal(csvCell(null),'""');
  assert.equal(csvCell('été 2026'),'"été 2026"');
});
