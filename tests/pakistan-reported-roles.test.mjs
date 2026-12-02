import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {pakistanEvidenceMode,pakistanSupportingEvidence} from '../src/pakistan-reported-roles.ts';

const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const drap=read('../lanes/b-c-h-j-drap-role/receipt.json');
const cuin=read('../lanes/b-h-pakistan-cuin/receipt.json');
const runtime=read('../lanes/b-h-i-pakistan-reader/runtime.json');
const release=read('../public/data/release.json');
const route={page:'organization',q:'',jurisdiction:'PK',record:''};
const pick=(value,fields)=>Object.fromEntries(fields.split(' ').map(k=>[k,value[k]]));

test('only role rows and three minimum separately pinned identifier sources enter runtime',()=>{
  const {drap:d,comparison:c}=runtime;
  assert.deepEqual(Object.keys(runtime),['drap','comparison']);
  assert.deepEqual(d,{
    retrievedOn:drap.retrieved_on,
    sources:drap.sources.map(s=>pick(s,'meeting meeting_date agenda_item agenda_header_page row_page url sha256')),
    observations:drap.observations,
  });
  assert.ok(d.observations.every(row=>row.site_country_as_reported===null));
  assert.deepEqual(Object.keys(c),['retrievedOn','reviewedComparison','archive','selfReport','format']);
  const p=cuin.projection;
  const from=(x,fields)=>({...pick(x,fields),url:cuin.sources[x.file].url,sha256:cuin.sources[x.file].original_captures[0].sha256});
  assert.equal(c.retrievedOn,cuin.retrieved_on);
  assert.deepEqual(c.archive,from(p.registry_archive,'page column_header_page cuin_as_shown name_as_shown auditor_appointment_date_as_shown'));
  assert.deepEqual(c.selfReport,from(p.company_self_report,'section cuin_as_shown name_as_shown incorporation_date_as_self_reported'));
  assert.deepEqual(c.format,from(p.format_reference,'page form cuin_boxes'));
  assert.equal(c.reviewedComparison,p.bounded_link.comparison_key);
  assert.equal(c.archive.cuin_as_shown.padStart(c.format.cuin_boxes,'0'),c.selfReport.cuin_as_shown);
  assert.ok(!release.sources.some(s=>d.sources.some(x=>s.url===x.url)||[c.archive,c.selfReport,c.format].some(x=>s.url===x.url)));
  assert.ok(!release.claims.some(r=>d.observations.some(x=>x.id===r.id)));
});

test('only unselected or PK Organization roots offer this reader; exact search does not make a join',()=>{
  assert.equal(pakistanEvidenceMode({...route,jurisdiction:''}),'entry');
  assert.equal(pakistanSupportingEvidence({...route,jurisdiction:''}),undefined);
  for(const change of [{jurisdiction:'US'},{page:'partners'},{page:'evidence'},{page:'overview'},{record:'drap-mdb-92-p6-r6-roles'}]){
    assert.equal(pakistanEvidenceMode({...route,...change}),'none');
    assert.equal(pakistanSupportingEvidence({...route,...change}),undefined);
  }
  const get=q=>pakistanSupportingEvidence({...route,q});
  const keys=v=>v.drap.map(({row,source})=>[row.meeting,row.page,row.row,source.agenda_header_page]);
  assert.deepEqual(keys(get('ELI-00160')),[[92,6,6,4],[93,27,20,18],[93,27,21,18]]);
  assert.equal(get('ELI-00160').comparison,undefined);
  assert.deepEqual(keys(get('2025-07-16')),[[93,27,20,18],[93,27,21,18]]);
  assert.deepEqual(keys(get('0063262')),[]);
  assert.equal(get('63262').comparison?.selfReport.cuin_as_shown,'0063262');
  assert.equal(get('Martin Dow').drap.length,3);
  assert.ok(get('Martin Dow').comparison);
  for(const q of ['2245451','3001573851','Merck','2021','approval','France','Tcoag']){
    assert.deepEqual(get(q),{drap:[],comparison:undefined});
  }
});
