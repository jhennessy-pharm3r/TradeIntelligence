import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {rosterCandidatesFor,rosterMode,rosterObservation,rosterQuery,rosterScope,unlinkedRosterObservations} from '../src/organization-candidate-roster.ts';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const source=load('../lanes/b-c-h-organization-eligibility/ledger.json');
const release=validateRelease(load('../public/data/release.json'));
const all=parseRoute('#/organization');

test('Organization roster model preserves one exact disposition per lead and separate receipt namespaces',()=>{
  assert.equal(rosterMode(all),'roster');
  assert.deepEqual(rosterQuery(all).candidates,source.candidateDispositions);
  assert.deepEqual(rosterScope,{rows:41,countries:20,counts:source.coverage.rosterDispositionCounts});
  for(const o of source.observations){
    assert.deepEqual(rosterObservation(o.observationId),o);
    assert.deepEqual(rosterQuery({...all,q:o.observationId}).observation,o);
  }
  for(const r of source.candidateDispositions)
    assert.deepEqual(rosterQuery({...all,q:r.candidateId.toLowerCase()}).selected,r);
  assert.equal(unlinkedRosterObservations.length,3);
  assert.deepEqual(rosterCandidatesFor('ie-cro:company:482053').map(r=>r.candidateId),['STAGO-007','STAGO-009']);
  assert.deepEqual(rosterCandidatesFor('us-fda:fei:3009022753:refusal').map(r=>r.candidateId),['STAGO-007']);
  assert.equal(rosterQuery({...all,q:'51160398700021'}).observation.recordKey.namespace,'fr-sirene:siret');
  assert.equal(rosterQuery({...all,q:'SIREN 304578438'}).observation.recordKey.value,'30457843800026');
  assert.equal(rosterQuery({...all,q:'FEI 304578438'}).observation,undefined);
  assert.equal(rosterQuery({...all,q:'305151409'}).keyMatches.length,5);
  assert.equal(rosterQuery({...all,q:'305151409'}).observation,undefined);
  assert.equal(rosterQuery({...all,q:'STAGO-022'}).selected.joins,'no_address_bridge');
  assert.equal(rosterQuery({...all,q:'STAGO-019'}).selected.observationRefs,undefined);
});

test('Roster discovery, evidence jurisdiction and published/export scopes do not cross',()=>{
  assert.equal(rosterMode({...all,jurisdiction:'FR'}),'entry');
  for(const change of [{jurisdiction:'FR'},{page:'overview'},{page:'partners'},{page:'trade'},{page:'products'},
    {page:'evidence'},{record:'org-hemosonics'}]) assert.deepEqual(rosterQuery({...all,...change}).candidates,[]);
  for(const q of ['3005261996','Planta 17','street or parcel','SIRET absent']) assert.deepEqual(rosterQuery({...all,q}).candidates,[]);
  for(const q of ['STAGO-012','STAGO-022','30457843800026','51160398700021']){
    const canonical={...all,page:'evidence',q};
    assert.deepEqual(selectClaims(release,canonical),[]);
    assert.deepEqual(evidenceExportRows(release,canonical),[]);
  }
});
