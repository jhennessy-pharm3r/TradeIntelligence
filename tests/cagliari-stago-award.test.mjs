import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cagliariAward,selectCagliariAward} from '../src/cagliari-stago-award.ts';
import {evidenceJurisdictionOptions} from '../src/evidence-jurisdiction-options.ts';

const route=(q='',jurisdiction='',page='organization',record='')=>({page,q,jurisdiction,record});
test('one original Italy award is keyed by CIG, tender and procedure, not a bare decision number',()=>{
 for(const q of ['BA2917C74B','pi024245-26','51694caf-c84a-44ea-82d8-d76d83d1f1b1']) assert.equal(selectCagliariAward(route(q)),cagliariAward);
 assert.equal(selectCagliariAward(route('Stago  Italia','IT')),cagliariAward);
 assert.equal(selectCagliariAward(route('Cagliari award 627','IT')),cagliariAward);
 for(const r of [route('627','IT'),route('BA2917C74','IT'),route('Stago Italia'),route('BA2917C74B','CZ'),route('BA2917C74B','IT','products'),route('BA2917C74B','IT','organization','other'),route('ST GENESIA','IT'),route('')])
  assert.equal(selectCagliariAward(r),undefined);
});
test('award and tender figures and evidence dates cannot be interchanged',()=>{
 assert.deepEqual([cagliariAward.awardEurExVat,cagliariAward.tenderEurExVat,cagliariAward.termYears],[79280,750000,4]);
 assert.ok(cagliariAward.decisionDate<cagliariAward.outcomePosted);
 assert.equal(cagliariAward.source.bytes,47537);
 assert.equal(cagliariAward.source.sha256.length,64);
 assert.ok(evidenceJurisdictionOptions(['US'],'organization','IT').supporting.includes('IT'));
 assert.ok(evidenceJurisdictionOptions(['US','IT'],'organization','IT').published.includes('IT'));
 assert.ok(!evidenceJurisdictionOptions(['US','IT'],'organization','IT').supporting.includes('IT'));
});
