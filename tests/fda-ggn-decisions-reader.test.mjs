import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {fdaHistoricalEvidence,fdaHistoricalMode,reconcileHistoricalDecisions} from '../src/fda-historical-decisions.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';

const read=p=>readFileSync(new URL(p,import.meta.url));
const bytes=read('../lanes/d-i-fda-ggn-decisions/receipt.json');
const source=JSON.parse(bytes);
const runtime=JSON.parse(read('../lanes/d-i-fda-ggn-reader/runtime.json'));
const release=validateRelease(JSON.parse(read('../public/data/release.json')));
const route=parseRoute('#/products?country=US');

test('runtime GGN support matches the original checked receipt with no legacy input or extra sources',()=>{
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'7856bb168bd69f16dcb8fbef065f49717182d18eb2a2748d7f716bb166cd016f');
  const {capturedOn,originalArchive,originalRecordPages,selectedDecisions}=source;
  const {url,sha256,member,memberDate}=originalArchive;
  assert.deepEqual(runtime,{publisher:'U.S. Food and Drug Administration',capturedOn,archive:{url,sha256,member,memberDate},
    decisions:selectedDecisions.map(r=>{
      const {url,sha256}=originalRecordPages[r.kNumber];
      return {...r,source:{url,sha256}};
    })});
  assert.deepEqual(fdaHistoricalEvidence({...route,q:'GGN'})?.rows.map(r=>[r.kNumber,r.decisionDate,r.archiveRecordNumber]),[
    ['K010324','2001-04-09',3563],['K010350','2001-04-09',3586],['K120014','2013-03-14',39069]]);
  assert.doesNotMatch(JSON.stringify(runtime),/legacy|contact|clinical|authorization|ImportDemo|2245451/i);
});

test('GGN search and route scope do not create canonical findings, other devices or exports',()=>{
  for(const override of [{jurisdiction:'CA'},{jurisdiction:'FR'},{page:'evidence'},{page:'trade'},{page:'partners'},
    {record:'K010324'},{record:'fda-decision-jpa-k212183'}]){
    assert.equal(fdaHistoricalMode({...route,...override}),'none');
    assert.equal(fdaHistoricalEvidence({...route,...override}),undefined);
  }
  assert.equal(fdaHistoricalMode({...route,jurisdiction:''}),'entry');
  for(const [q,count] of [['K010324',1],[' k120014 ',1],['2001-04-09',2],['2013-03-14',1],
    ['GGN',3],['Substantially Equivalent',26],['K212183',0],['DEN180017',0],['2245451',0],['97137',0],['current',0]]){
    assert.equal(fdaHistoricalEvidence({...route,q})?.rows.length,count,q);
  }
  for(const row of fdaHistoricalEvidence(route).rows){
    const scope={...route,page:'evidence',q:row.kNumber};
    assert.deepEqual(selectClaims(release,scope),[]);
    assert.deepEqual(evidenceExportRows(release,scope),[]);
    assert.ok(!release.sources.some(s=>s.url===row.source?.url));
  }
});


test('additional projection exactly matches #107 and both cohorts share one archive without duplicate results',()=>{
  const bytes=read('../lanes/d-i-fda-other-510k/receipt.json');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'dfd2a9479e59d85bc81f2f83e17aa98cd9c1cd54329b91a0031b703250b32567');
  const other=JSON.parse(bytes);
  const projected=JSON.parse(read('../lanes/d-i-fda-other-510k-reader/runtime.json'));
  assert.deepEqual(projected,{archiveSha256:other.fdaArchive.sha256,decisions:other.decisions});
  assert.deepEqual([runtime.archive.url,runtime.archive.member,runtime.archive.memberDate,runtime.capturedOn],
    [other.fdaArchive.url,other.fdaArchive.member,other.fdaArchive.memberDate,other.reviewedOn]);
  const view=fdaHistoricalEvidence(route);
  assert.equal(new Set(view.rows.map(r=>r.kNumber)).size,26);
  assert.equal(view.rows.filter(r=>r.source).length,3);
  const selected=view.rows.filter(r=>!r.source);
  assert.equal(selected.length,23);
  assert.equal(selected.filter(r=>r.submissionType==='Traditional').length,14);
  assert.equal(selected.filter(r=>r.submissionType==='Special').length,9);
  for(const [q,n] of [['K260214',1],['k132076',1],['2014-01-10',2],['GIR',3],['KFF',3],['JPA',0]])
    assert.equal(fdaHistoricalEvidence({...route,q})?.rows.length,n,q);
  assert.equal(reconcileHistoricalDecisions(runtime,{...projected,archiveSha256:'bad'}),undefined);
  for(const change of [{kNumber:projected.decisions[1].kNumber},{kNumber:runtime.decisions[0].kNumber},
      {kNumber:'DEN180017'},{productCode:'JPA'},{recordNumber:runtime.decisions[0].archiveRecordNumber}]){
    const decisions=projected.decisions.map((r,i)=>i===0?{...r,...change}:r);
    assert.equal(reconcileHistoricalDecisions(runtime,{...projected,decisions}),undefined);
  }
});
