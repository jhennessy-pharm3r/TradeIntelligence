import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {frStatisticalGeocodes} from '../src/fr-statistical-geocodes.ts';

const read=p=>JSON.parse(readFileSync(p,'utf8'));
const receipt=read('lanes/fr-insee-statistical-geocode/receipt.json');
const data=read('src/fr-statistical-geocodes.runtime.json');
const route={page:'organization',jurisdiction:'FR',q:'',record:''};
const keys=x=>Object.keys(x).sort();

test('published supporting fields equal the landed source receipt and nothing spatial is admitted',()=>{
  assert.deepEqual(keys(data),['audit','municipalReference','observations','source']);
  assert.deepEqual(keys(data.source),['artifactMonth','catalogue','licence','licenceUrl','observedOnUtc','publisher','resourceId','resourceUpdatedUtc','snapshotStockDay']);
  for(const [key,val] of Object.entries(data.source))assert.deepEqual(val,receipt.source[key],key);
  assert.deepEqual(data.audit,{
    scoped206RangesIncludingHeader:receipt.coverage.scoped206RangesIncludingHeader,
    scoped206BytesIncludingHeader:receipt.coverage.scoped206BytesIncludingHeader,
    identicalRepeatedRanges:receipt.source.identicalRepeatedRanges,
    fullFileReplayed:false,dictionaryLocator:receipt.dictionary.locator,dictionaryCatalogueDigestMatched:false,
  });
  assert.deepEqual(data.observations.map(({communeLabel,limit,...row})=>row),receipt.observations);
  assert.equal(new Set(data.observations.map(row=>row.siret)).size,6);
  for(const {locator,qualityCode,communeLabel,limit} of data.observations){
    assert.deepEqual(keys(locator),['fileRow0','rowGroup0','rowWithinGroup0']);
    assert.equal(qualityCode,'11'); assert.ok(communeLabel&&limit);
  }
  assert.deepEqual(keys(data.municipalReference),['addressKey','capturedOnUtc','certified','disagreement','municipalityCode','positionCode','publisher','row1IncludingHeader','siret','sourceRowUpdate','terms']);
  const {siret,...municipal}=data.municipalReference;
  assert.equal(siret,'30515140900136');
  for(const [key,val] of Object.entries(municipal))assert.deepEqual(val,receipt.municipalReference[key],key);
  const wire=JSON.stringify(data);
  assert.doesNotMatch(wire,/longitude|latitude|rue |avenue |allée |versionedFile|snapshotSha256|X_LON|\b(?:x|y)\b":/i);
});

test('only exact France Organization queries filter the bounded cohort',()=>{
  assert.equal(frStatisticalGeocodes(route).observations.length,6);
  for(const row of data.observations){
    const result=frStatisticalGeocodes({...route,q:row.siret});
    assert.deepEqual(result.observations,[row]);
    assert.equal(Boolean(result.municipal),row.siret==='30515140900136');
  }
  for(const q of ['30515140900079','305151409','Taverny','00078','3001573851','40101116800058']){
    const result=frStatisticalGeocodes({...route,q});
    assert.equal(result.observations.length,0);assert.equal(result.municipal,undefined);
  }
  for(const patch of [{page:'partners'},{page:'evidence'},{page:'products'},{page:'trade'},{jurisdiction:'CA'},
    {jurisdiction:''},{record:'fda-facility-3001573851'}])assert.equal(frStatisticalGeocodes({...route,...patch}),undefined);
});
