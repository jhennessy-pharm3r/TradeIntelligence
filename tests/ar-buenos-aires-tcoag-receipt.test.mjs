import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

const m=JSON.parse(readFileSync(new URL('../lanes/d-j-ar-buenos-aires-tcoag/receipt.json',import.meta.url),'utf8'));

test('five exact Illia acts witness one Destiny Plus serial without asserting continuity',()=>{
  const a=m.illia.proceedings;
  assert.equal(a.length,5);
  assert.equal(new Set(a.map(r=>r.serialAsFiled.replace(/[^A-Z0-9]/g,''))).size,1);
  assert.equal(a[0].serialAsFiled.replace(/[^A-Z0-9]/g,''),m.illia.normalizedDeviceKey);
  assert.equal(new Set(a.map(r=>r.tenderId)).size,5);
  assert.ok(a.every(r=>r.decisionDate<=r.publicationDate));
  assert.deepEqual(a.filter(r=>r.award!==null).map(r=>[r.tenderId,r.award.amountMinor,r.award.lineCount]),[['428-1609-LPU18',78936200,8]]);
  assert.equal(m.illia.heldLead.actId,'118/HQ/24');
  assert.equal(m.illia.heldLead.bodyVerified,false);
  assert.equal(a.some(r=>r.actId===m.illia.heldLead.actId),false);
  assert.equal(m.boundaries.historicalContinuousUseVerified,false);
});

test('Argerich supply award does not value a loan or match the Illia serial',()=>{
  assert.equal(m.argerich.supplyAward.amountMinor,1197455596);
  assert.equal(m.argerich.supplyAward.lineCount,24);
  assert.equal(m.argerich.loan.dt100SerialAsFiled,'16H30202');
  assert.equal(m.argerich.loan.destinyPlusSerial,null);
  assert.equal(m.argerich.loan.exactLoanUnitCount,null);
  assert.equal(m.boundaries.argerichMatchedToIlliaSerial,false);
  assert.equal(m.boundaries.awardEqualsPayment,false);
  assert.equal(m.boundaries.equipmentAwardValueReported,false);
  assert.equal(m.boundaries.runtimeFindingsAdmitted,0);
  assert.equal(Object.keys(m.sources).length,6);
  for(const f of Object.values(m.sources)){
    assert.ok(f.bytes>0);
    assert.match(f.sha256,/^[a-f0-9]{64}$/);
    assert.match(f.url,/^https:\/\/documentosboletinoficial\.buenosaires\.gob\.ar\/publico\//);
  }
});
