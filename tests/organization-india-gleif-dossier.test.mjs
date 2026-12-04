import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {rosterQuery,rosterScope} from '../src/organization-candidate-roster.ts';
import {registryDossiersFor,registryDossierForExactQuery} from '../src/organization-registry-dossiers.ts';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const source=load('../lanes/c02-in-stago-lei/receipt.json');
const frozen=load('../lanes/b-c-h-organization-eligibility/ledger.json');
const release=validateRelease(load('../public/data/release.json'));
const route=parseRoute('#/organization');
const {lei,cinAsRegisteredAndValidated:cin}=source.identity;
const lead=source.discoveryLeadOnly;
const id='in-gleif:lei:'+lei.toLowerCase();

test('India has one local dossier, exact IDs and date fields, and existing lead dispositions are unchanged',()=>{
  const [entry]=registryDossiersFor(lead);
  assert.equal(registryDossiersFor(lead).length,1);
  assert.equal(entry.id,id);
  assert.deepEqual(entry.facts.identifiers,{LEI:lei,CIN:cin});
  assert.deepEqual(entry.facts.clocks,source.clocks);
  assert.equal(entry.facts.authorityCode,source.validationAuthority.code);
  assert.equal(entry.capture,source.capturedOnUtc);
  assert.equal(entry.licence,source.licence);
  assert.deepEqual(Object.keys(entry.facts).sort(),['authorityCode','authorityName','authorityRegistry','authorityVersion',
    'clocks','corroboration','identifiers','nameAsPublished']);
  assert.equal(registryDossiersFor('STAGO-026').length,2);
  assert.equal(registryDossiersFor('STAGO-037').length,1);
  assert.deepEqual(registryDossiersFor('STAGO-024'),[]);
  assert.equal(rosterScope.rows,frozen.coverage.rosterRows);
  assert.deepEqual(rosterScope.counts,frozen.coverage.rosterDispositionCounts);
  assert.equal(rosterQuery({...route,q:lead}).selected.disposition,
    frozen.candidateDispositions.find(row=>row.candidateId===lead).disposition);
});

test('Only exact India keys work; no names, concatenation, wrong namespace, or partial matches',()=>{
  for(const q of [id,lei,cin,'LEI '+lei,'CIN '+cin])assert.equal(rosterQuery({...route,q}).dossier.id,id);
  for(const q of [id+'7',lei.slice(0,-1),cin.slice(0,-1),'LEI '+cin,'CIN '+lei,'IN '+cin,
                  'SIREN '+cin,'STAGO INDIA',source.identity.legalName,lei+' '+cin]){
    assert.equal(registryDossierForExactQuery(q),undefined,q);
    assert.equal(rosterQuery({...route,q}).dossier,undefined,q);
  }
});

test('India identifiers are not canonical evidence, other pages, filtered records, maps or exports',()=>{
  const exportRoute={...route,page:'evidence'};
  const before=evidenceExportRows(release,exportRoute);
  assert.ok(before.length>0);
  for(const q of [lei,cin,id]){
    for(const scope of [{jurisdiction:'IN'},{jurisdiction:'US'},{record:'org-hemosonics'},{page:'atlas'},
                        {page:'trade'},{page:'products'},{page:'evidence'},{page:'partners'}]){
      assert.equal(rosterQuery({...route,...scope,q}).dossier,undefined);
    }
    assert.deepEqual(selectClaims(release,{...exportRoute,q}),[]);
    assert.deepEqual(evidenceExportRows(release,{...exportRoute,q}),[]);
    assert.ok(!JSON.stringify(before).toLowerCase().includes(q.toLowerCase()));
  }
});
