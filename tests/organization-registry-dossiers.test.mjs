import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {rosterQuery,rosterScope} from '../src/organization-candidate-roster.ts';
import {registryDossiersFor,registryDossierForExactQuery} from '../src/organization-registry-dossiers.ts';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const source=load('../lanes/b-c-organization-identifier-cohort/receipt.json');
const frozen=load('../lanes/b-c-h-organization-eligibility/ledger.json');
const release=validateRelease(load('../public/data/release.json'));
const route=parseRoute('#/organization');

test('Organization follow-up keeps two separate historical notices and one Swiss legal unit',()=>{
  const [old,current]=registryDossiersFor('STAGO-026');
  assert.equal(old.id,'br-dodf:cnpj:22260124000220');
  assert.equal(current.id,'br-dodf:cnpj:22260124000149');
  assert.deepEqual([old.facts,current.facts],source.observations.brazil);
  assert.equal(old.facts.amendmentSignatureDateAsReported,undefined);
  assert.notEqual(old.source.url,current.source.url);
  const [swiss]=registryDossiersFor('STAGO-037');
  assert.equal(swiss.id,'ch-zefix:ehraid:1030571');
  assert.deepEqual(swiss.facts,source.observations.switzerland);
  assert.match(swiss.reuse.federalDatasetRights,/Provide-the-Source$/);
  assert.equal(swiss.facts.registryEffectiveDate,null);
  assert.deepEqual(registryDossiersFor('STAGO-024'),[]);
  assert.deepEqual(rosterScope.counts,frozen.coverage.rosterDispositionCounts);
});

test('exact routed names and namespaces do not combine records or promote root-only/bogus keys',()=>{
  const old='br-dodf:cnpj:22260124000220';
  const current='br-dodf:cnpj:22260124000149';
  const swiss='ch-zefix:ehraid:1030571';
  for(const q of ['CNPJ 22.260.124/0002-20','22260124000220',source.observations.brazil[0].nameAsPublished])
    assert.equal(rosterQuery({...route,q}).dossier.id,old);
  for(const q of ['CNPJ 22.260.124/0001-49','22260124000149',source.observations.brazil[1].nameAsPublished,current])
    assert.equal(rosterQuery({...route,q}).dossier.id,current);
  for(const q of ['CHID CH66022310119','CHE-220.463.002','UID CHE220463002','EHRAID 1030571','Stago CH S.A.','Stago CH SA',swiss])
    assert.equal(rosterQuery({...route,q}).dossier.id,swiss);
  for(const q of ['CNPJ 22260124','CNPJ 22.260.124/0001-20','UID 1030571','STAGO-024','Stago CH','Stago Brasil Ltda.','Glattbrugg','Sägereistrasse 20'])
    assert.equal(registryDossierForExactQuery(q),undefined);
  assert.equal(rosterQuery({...route,q:'Stago Brasil'}).selected.candidateId,'STAGO-026');
});

test('no dossier facts in canonical evidence, exports or other pages',()=>{
  for(const q of ['22.260.124/0001-49','CHE220463002','1030571','22260124000220']){
    for(const c of [{page:'partners'},{page:'products'},{page:'trade'},{page:'evidence'},{jurisdiction:'CH'},{record:'org-hemosonics'}])
      assert.equal(rosterQuery({...route,...c,q}).dossier,undefined);
    assert.deepEqual(selectClaims(release,{...route,page:'evidence',q}),[]);
    assert.deepEqual(evidenceExportRows(release,{...route,page:'evidence',q}),[]);
  }
});
