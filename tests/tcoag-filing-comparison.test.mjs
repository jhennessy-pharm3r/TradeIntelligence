import test from 'node:test';
import assert from 'node:assert/strict';
import {selectTcoagFilingComparison} from '../src/tcoag-filing-comparison.ts';

const route={page:'products',jurisdiction:'',q:'',record:''};
const view=(q,jurisdiction='')=>selectTcoagFilingComparison({...route,q,jurisdiction});

test('Destiny Plus separates Anvisa holder, GUDID labeler, FDA filing role, original applicant and Canadian company',()=>{
  const row=view('Destiny Plus');
  assert.equal(row.br.registrationNumberAsShown,'81457600004');
  assert.equal(row.br.legalManufacturerAsShown,'TCOAG IRELAND LIMITED');
  assert.match(row.br.registrationHolderAsShown,/^STAGO BRASIL /);
  assert.equal(row.us.identity.primaryDi,'05391521421029');
  assert.equal(row.us.identity.versionModelNumber,'H01000P');
  assert.equal(row.us.identity.catalogNumber,null);
  assert.equal(row.historicUs.catalogue,'A9474');
  assert.equal(row.historicUs.applicant,'Sigma Diagnostics');
  assert.equal(row.historicUs.application,'K021162');
  assert.equal(row.historicUs.date,'2002-08-30');
  assert.equal(row.historicUs.label,'AMAX Destiny Coagulation Analyzer');
  assert.notEqual(row.historicUs.catalogue,row.us.identity.versionModelNumber);
  assert.deepEqual(row.listings.map(r=>r.fei).sort(),['2245451','3003943960']);
  assert.equal(row.canada.company,'TCOAG IRELAND LIMITED');
  assert.equal(row.canada.device.end_date,'2019-09-06');
  assert.equal(row.canada.licence.end_date,'2019-09-06');
});

test('scoped views preserve source choices but do not show a foreign regulator record',()=>{
  const br=view('81457600004','BR'),us=view('05391521421029','US'),ca=view('63771/240324','CA');
  assert.deepEqual(br.choices.map(c=>c.country),['BR','US','CA']);
  assert.ok(br.br&&!br.us&&!br.canada&&!br.historicUs);
  assert.ok(us.us&&!us.br&&!us.canada&&us.historicUs);
  assert.ok(ca.canada&&!ca.us&&!ca.br&&!ca.historicUs);
  assert.equal(view('DT 100').choices.length,1);
  assert.equal(view('DT 100','US'),undefined);
  assert.equal(view('KC1 Delta','CA'),undefined);
  assert.equal(view('Destiny Plus','FR'),undefined);
  for(const q of ['Destiny','K021162','A9474','Destiny Max','TRINICAL','TCOAG','814576000040','63875']){
    assert.equal(view(q),undefined,q);
  }
  assert.equal(view('KC® 1 Delta').us.identity.versionModelNumber,'G05000');
  assert.equal(view('KC® 4 Delta').us.identity.versionModelNumber,'N04000');
  assert.equal(selectTcoagFilingComparison({...route,q:'Destiny Plus',record:'a-record'}),undefined);
});

