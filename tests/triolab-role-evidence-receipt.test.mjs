import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const receipt=load('../lanes/b-h-triolab-role/receipt.json');
const release=load('../public/data/release.json');
const p=receipt.projection;

test('one exact Finnish-company TED role is separate from the listing and period ownership',()=>{
  assert.equal(p.sellerListing.entityAsShown,'Triolab Oy');
  assert.equal(p.sellerListing.firstPartyBusinessId,'0629706-0');
  assert.equal(p.sellerListing.listingLabel,'STA Compact Max');
  assert.equal(p.sellerListing.datedCommercialRoleFromListing,null);
  assert.equal(p.estoniaPublicAward.winnerIdAsShown,'06297060');
  assert.equal(p.estoniaPublicAward.awardSubjectEquipmentAsShown,'STAR Max (Stago)');
  assert.deepEqual([
    p.estoniaPublicAward.contractConclusionDateAsReported,p.estoniaPublicAward.noticeDispatchDateAsReported,
    p.estoniaPublicAward.noticePublicationDateAsReported,p.estoniaPublicAward.contractScopedWinnerDecisionDate,
  ],['2026-02-19+02:00','2026-02-25+02:00','2026-02-26+01:00',null]);
  assert.equal(p.reportPeriodOwnership.reportingYear,2025);
  assert.equal(p.reportPeriodOwnership.ownershipIntervalVerified,null);
  assert.deepEqual(p.reportPeriodOwnership.distinctSimilarRows,['Triolab AB','Triolab (Baltics) Oy']);
  assert.deepEqual(p.admission,{
    sameFinnishLegalEntity:true,ownershipAtAwardDateVerified:false,
    directStagoCommercialCounterpartyVerified:false,addTradingPartner:false,
  });
});

test('only factual minimum and publisher audit pins are retained; no admission to release',()=>{
  assert.equal(Object.keys(receipt.sources).length,6);
  for(const pin of Object.values(receipt.sources)){
    assert.match(pin.sha256,/^[a-f0-9]{64}$/);
    assert.match(pin.capturedAtUtc,/^2026-12-02T/);
    assert.equal(new URL(pin.url).protocol,'https:');
    assert.ok(!release.sources.some(entry=>entry.url===pin.url));
  }
  assert.ok(!release.claims.some(claim=>claim.originalId==='136730-2026'||claim.roleProfile?.counterparty==='Triolab Oy'));
  assert.doesNotMatch(JSON.stringify(p),/2000-01-01|street|email|telephone|amount|price|signatureTime/i);
});
