import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {fdaGgnEvidence,fdaGgnMode} from '../src/fda-ggn-decisions.ts';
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
  assert.deepEqual(fdaGgnEvidence(route)?.rows.map(r=>[r.kNumber,r.decisionDate,r.archiveRecordNumber]),[
    ['K010324','2001-04-09',3563],['K010350','2001-04-09',3586],['K120014','2013-03-14',39069]]);
  assert.doesNotMatch(JSON.stringify(runtime),/legacy|contact|clinical|authorization|ImportDemo|2245451/i);
});

test('GGN search and route scope do not create canonical findings, other devices or exports',()=>{
  for(const override of [{jurisdiction:'CA'},{jurisdiction:'FR'},{page:'evidence'},{page:'trade'},{page:'partners'},
    {record:'K010324'},{record:'fda-decision-jpa-k212183'}]){
    assert.equal(fdaGgnMode({...route,...override}),'none');
    assert.equal(fdaGgnEvidence({...route,...override}),undefined);
  }
  assert.equal(fdaGgnMode({...route,jurisdiction:''}),'entry');
  for(const [q,count] of [['K010324',1],[' k120014 ',1],['2001-04-09',2],['2013-03-14',1],
    ['GGN',3],['Substantially Equivalent',3],['K260214',0],['2245451',0],['97137',0],['current',0]]){
    assert.equal(fdaGgnEvidence({...route,q})?.rows.length,count,q);
  }
  for(const row of runtime.decisions){
    const scope={...route,page:'evidence',q:row.kNumber};
    assert.deepEqual(selectClaims(release,scope),[]);
    assert.deepEqual(evidenceExportRows(release,scope),[]);
    assert.ok(!release.sources.some(s=>s.url===row.source.url));
  }
});
