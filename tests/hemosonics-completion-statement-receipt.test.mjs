import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const receipt=load('../lanes/b-i-hemosonics-completion/receipt.json');
const release=load('../public/data/release.json');

test('one completed-acquisition announcement is separate from the prior year milestone and closing',()=>{
  const {companyAnnouncement:a,advisorCorroboration:b,priorYearOnlyMilestone:m,addedCanonicalFindings}=receipt.projection;
  assert.equal(a.groupAsNamed,'Stago Group');
  assert.equal(a.targetAsNamed,'HemoSonics LLC');
  assert.equal(a.announcementDate,'2017-05-30');
  assert.match(a.action,/announcement.*completed/);
  assert.equal(a.exactLegalClosingDate,null);
  assert.equal(a.exactLegalBuyerVehicle,null);
  assert.equal(b.announcementDate,a.announcementDate);
  assert.match(b.relationship,/same announcement.*not a second event/);
  assert.equal(m.reportedYear,'2017');
  assert.equal(m.physicalPage,2);
  const prior=release.claims.find(c=>c.id===m.existingClaimId);
  assert.equal(prior.sourceId,m.sourceId);
  assert.equal(prior.corporateProfile.date,'2017');
  assert.equal(prior.date,null);
  assert.equal(addedCanonicalFindings,0);
  assert.ok(!release.sources.some(s=>s.id===a.sourceId||s.id===b.sourceId));
});

test('three public originals retain only factual locators and four exact capture pins',()=>{
  assert.equal(receipt.reuse.rights,'link-only');
  assert.deepEqual(Object.keys(receipt.sources),['hemosonics.html','advisor.pdf','stago.pdf']);
  const pins=Object.values(receipt.sources).flatMap(s=>s.captures);
  assert.equal(pins.length,4);
  assert.equal(new Set(pins.map(p=>p.sha256)).size,4);
  for(const hash of pins.map(p=>p.sha256))assert.match(hash,/^[a-f0-9]{64}$/);
  assert.doesNotMatch(JSON.stringify(receipt.projection),/address|price|phone|capital|FEI|person|product|terms/i);
});
