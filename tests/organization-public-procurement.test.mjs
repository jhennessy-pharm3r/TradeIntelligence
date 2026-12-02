import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {parseRoute} from '../src/model.ts';
import {procurementObservations as rows,procurementRows,procurementSelection,procurementHref} from '../src/organization-procurement/model.ts';

const exact=[
 ['8d433ccb3150731bd361298a344012545f71640e','c-h-boamp-ugap-roles'],
 ['401d65659a4ac367a3c09dfd6d58ac140aa916f7','b-h-triolab-role'],
 ['613d3c32b6cd95158cbf58146253d796321b8b6c','d-h-i-uthealth-stago-po'],
 ['d27373d89d66d35eb3230f7290400785ba77c159','b-h-pharmac-decision']
];
const load=()=>exact.map(([sha,area])=>{
  const bytes=readFileSync(new URL(`../lanes/${area}/receipt.json`,import.meta.url));
  assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),sha);
  return JSON.parse(bytes);
});
const row=id=>rows.find(r=>r.eventKey===id);
const labels=r=>r.participants.map(x=>x.label);
const witness=(r,source)=>assert.deepEqual(r.witness,{url:source.url,sha256:source.sha256});

test('chronology matches four exact reviewed receipts without new roles or inventory counts',()=>{
  const [fr,ee,us,nz]=load();
  const a=row('public-award-signature'),t=row('third-party-award-conclusion'),u=row('approved-order-line'),p=row('consultation-publication'),d=row('decision-announcement');
  assert.equal(new Set(rows.map(r=>r.caseKey)).size,4);
  assert.equal(rows.length,5);
  assert.equal(rows.reduce((n,r)=>n+r.participants.length,0),11);
  assert.equal(a.date,fr.award.agreement_signature_date);
  assert.notEqual(a.date,fr.award.negative_control.displayed_signature_date);
  assert.match(a.locator,/signature on physical page 30/);
  assert.equal(a.compositeSourcePartyKey,fr.award.composite.organization_ref);
  assert.deepEqual(labels(a),[fr.award.buyer.name_as_published,...fr.award.attributed_roles.map(x=>x.organization_name)]);
  assert.deepEqual(a.participants.map(p=>p.nativePartyKey),[fr.award.buyer.organization_ref,null,null]);
  witness(a,fr.sources['award.pdf']);
  assert.equal(t.date,ee.projection.estoniaPublicAward.contractConclusionDateAsReported);
  assert.deepEqual(labels(t),[ee.projection.estoniaPublicAward.buyerAsShown,ee.projection.estoniaPublicAward.winnerAsShown]);
  assert.equal(t.group,'excluded-from-stago-link');
  assert.equal(ee.projection.admission.directStagoCommercialCounterpartyVerified,false);
  assert.equal(ee.projection.admission.ownershipAtAwardDateVerified,false);
  witness(t,ee.sources['ted.xml']);
  assert.equal(u.date,us.projection.procurement.approvedOn);
  assert.deepEqual(labels(u),[us.projection.procurement.buyerAsPrinted,us.projection.procurement.supplierAsPrinted]);
  witness(u,us.sources['january-po.pdf']);
  assert.equal(p.caseKey,d.caseKey);
  assert.equal(p.date,nz.proposal.pageDate);
  assert.equal(d.date,nz.decision.pageDate);
  assert.notEqual(p.date,nz.proposal.footerDate);
  assert.notEqual(d.date,nz.decision.footerDate);
  assert.deepEqual(labels(p),[nz.issuer,nz.proposal.supplierAsNamed]);
  assert.deepEqual(labels(d),[nz.issuer,nz.decision.supplierAsNamed]);
  assert.notEqual(labels(p)[1],labels(d)[1]);
  witness(p,nz.proposal.source);witness(d,nz.decision.source);
  assert.ok(rows.every(r=>r.witness.sha256.length===64&&!/mailto:|[?&]q=/.test(r.witness.url)));
  assert.doesNotMatch(JSON.stringify(rows),/Cap Piercing|STAR Max|STA Compact|orderedQuantity|price|841025711|305151409/i);
});

test('exact selections are scoped to submitted search, jurisdiction and Organization list; duplicate IDs fail closed',()=>{
  const q='#/organization?q=417384&country=FR&geo=DE&at-other-search=test';
  const visible=procurementRows(parseRoute(q));
  assert.deepEqual(visible.map(r=>r.eventKey),['public-award-signature']);
  const target=procurementHref(q,'public-award-signature');
  assert.equal(target,q+'&at-org-procurement=public-award-signature');
  assert.equal(procurementSelection(target,visible),visible[0]);
  assert.equal(procurementHref(target),q);
  assert.equal(procurementSelection(target+'&at-org-procurement=public-award-signature',visible),undefined);
  assert.equal(procurementHref(q,'decision-announcement'),q);
  assert.equal(procurementSelection(target,procurementRows(parseRoute('#/organization?country=US'))),undefined);
  assert.deepEqual(procurementRows(parseRoute('#/organization?q=777777')),[]);
  assert.deepEqual(procurementRows(parseRoute('#/organization?record=org-stago-fr')),[]);
  assert.deepEqual(procurementRows(parseRoute('#/partners')),[]);
});
