import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {selectFdaDeNovoEvidence} from '../src/fda-denovo-evidence.ts';
import {fdaHistoricalEvidence} from '../src/fda-historical-decisions.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';

const read=p=>readFileSync(new URL(p,import.meta.url));
const scope=parseRoute('#/products?country=US');

test('one De Novo runtime card strictly projects the pinned original source receipt and no discovery metadata',()=>{
  const bytes=read('../lanes/d-i-fda-den180017/receipt.json');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'55d4e941c6a03da691fbbf4ad4f8c7889e7ecb231df8b445b3681db4bb75c4b4');
  const src=JSON.parse(bytes);
  const {url,sha256,locator}=src.sources.fda;
  const runtime=JSON.parse(read('../lanes/d-i-fda-den180017-reader/runtime.json'));
  assert.deepEqual(runtime,{publisher:src.authority,pathway:src.pathway,retrievedOn:src.retrievedOn,decision:src.official,source:{url,sha256,locator}});
  assert.deepEqual(selectFdaDeNovoEvidence(scope),runtime);
  assert.equal(runtime.decision.decisionKey,'DEN180017');
  assert.equal(runtime.decision.requesterAsPrinted,'hemosonics, llc');
  assert.equal(runtime.decision.decisionAsPrinted,'granted (DENG)');
  assert.doesNotMatch(JSON.stringify(runtime),/legacy|applicant|ImportDemo|case_only_text_difference|contact|address|clinical|cdn/i);
});

test('US Products literal filters do not attach this De Novo to other pathways, details, canonical sources or downloads',()=>{
  for(const q of ['', ' den180017 ', 'QFR', '2019-03-12', 'hemosonics', 'QPlus Cartridge', 'DENG', 'De Novo']){
    assert.equal(selectFdaDeNovoEvidence({...scope,q})?.decision.decisionKey,'DEN180017',q);
  }
  for(const q of ['DEN180018','K212183','K260214','GGN','SESE','3009022753','97137','current','2245451','03607450590265']){
    assert.equal(selectFdaDeNovoEvidence({...scope,q}),undefined,q);
  }
  for(const override of [{page:'overview'},{page:'evidence'},{page:'trade'},{page:'partners'},{page:'organization'},{page:'regulation'},
    {jurisdiction:''},{jurisdiction:'CA'},{jurisdiction:'FR'},{record:'den180017'},{record:'fda-decision-jpa-k212183'}]){
    assert.equal(selectFdaDeNovoEvidence({...scope,q:'DEN180017',...override}),undefined);
  }
  assert.equal(fdaHistoricalEvidence(scope)?.rows.length,26);
  assert.equal(fdaHistoricalEvidence({...scope,q:'DEN180017'})?.rows.length,0);
  const bytes=read('../public/data/release.json');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'d12e977a850735201d11d27d7dafcea330d8b923f3fb9bfe5d5d922cd04fba35');
  const release=validateRelease(JSON.parse(bytes));
  assert.equal(release.claims.filter(c=>c.decisionScope).length,8);
  const library={...scope,page:'evidence',q:'DEN180017'};
  assert.deepEqual(selectClaims(release,library),[]);
  assert.deepEqual(evidenceExportRows(release,library),[]);
  assert.ok(!release.sources.some(s=>s.url===selectFdaDeNovoEvidence(scope)?.source.url));
});
