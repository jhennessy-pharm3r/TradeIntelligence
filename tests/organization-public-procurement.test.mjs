import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {parseRoute,selectClaims} from '../src/model.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import release from '../public/data/release.json' with {type:'json'};
import {procurementAdministrativeRecords,procurementObservations,procurementRows,procurementSelection,procurementHref} from '../src/organization-procurement/model.ts';

const rows=procurementObservations.filter(r=>r.group!=='tender-intent-only');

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

test('tender-intent witness has a separate grain and does not search by bare identifiers',()=>{
  const intent=procurementObservations.filter(r=>r.group==='tender-intent-only');
  assert.equal(intent.length,1);
  const [r]=intent;
  assert.equal(r.date,'2026-07-27+02:00');
  assert.deepEqual(r.participants,[{label:'Stago BNL B.V.',role:'tenderer as filed',nativePartyKey:'ORG-0002'}]);
  assert.deepEqual(r.intent,{
    noticeType:'Voluntary ex-ante transparency notice (VEAT)',publicationNumber:'516330-2026',
    identifierAsFiled:'28057968',retrievedOnUtc:'2026-12-04',
  });
  assert.notEqual(r.participants[0].nativePartyKey,r.intent.publicationNumber);
  assert.match(r.locator,/TED 516330-2026; tenderer reference and organisation record ORG-0002; BT-501/);
  assert.match(r.institution,/No independent trade-register match/);
  const visible=(q='',country='')=>procurementRows(parseRoute('#/organization?'+new URLSearchParams({q,country}))).includes(r);
  assert.equal(visible(),true);
  assert.equal(visible('','NL'),true);
  assert.equal(visible('TED 516330-2026'),true);
  assert.equal(visible('Stago BNL B.V.','NL'),true);
  for(const q of ['516330-2026','28057968','ORG-0002','Stago BNL','BT-501','VEAT','LUMC'])assert.equal(visible(q),false,q);
  assert.equal(visible('TED 516330-2026','US'),false);
  assert.equal(visible('28057968','NL'),false);
  const q='#/organization?country=NL&q=TED+516330-2026';
  const hash=procurementHref(q,r.eventKey);
  assert.equal(procurementSelection(hash,procurementRows(parseRoute(hash))),r);
  assert.equal(procurementHref(hash),q);
  assert.equal(procurementSelection(hash+'&at-org-procurement='+r.eventKey,[r]),undefined);
  assert.equal(procurementHref('#/partners',r.eventKey),'#/partners');
});


test('one exact six-field administrative observation stays out of main, publisher-link and global search scopes',()=>{
  const data=readFileSync(new URL('../lanes/c02-fr-biocare-decp-party/receipt.json',import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'),'3d592d3b16aec4c7797e7c90fd0b0f8a61b1bf492f2729b0ed1efc0e6cac3d40');
  const witness=JSON.parse(data);
  const route=(q='',country='')=>parseRoute('#/organization?'+new URLSearchParams({q,country}));
  const [administrative]=procurementAdministrativeRecords(route('','FR'));
  assert.deepEqual(administrative,{
    jurisdiction:witness.jurisdiction,sourceCode:'DECP',
    attribution:'Direction des affaires juridiques (DAJ), French Ministry of the Economy',
    licence:witness.publisher.licenceAsSupplied,
    record:{...witness.record,holderIdentifierTypeAsFiled:'SIRET'},
  });
  const {contractIdAsFiled,buyerIdAsFiled,holderPosition1SiretAsFiled}=administrative.record;
  for(const country of ['','FR'])assert.equal(procurementAdministrativeRecords(route('  decp '+contractIdAsFiled+' ',country))[0],administrative);
  for(const q of [contractIdAsFiled,buyerIdAsFiled,holderPosition1SiretAsFiled,'STAGO BIOCARE','2026-01-08','DECP','417384']){
    assert.deepEqual(procurementAdministrativeRecords(route(q,'FR')),[],q);
  }
  const exact=route('DECP '+contractIdAsFiled,'FR');
  for(const other of [{page:'products'},{page:'evidence'},{page:'partners'},{record:contractIdAsFiled},{jurisdiction:'US'}]){
    assert.deepEqual(procurementAdministrativeRecords({...exact,...other}),[]);
  }
  assert.deepEqual(procurementAdministrativeRecords(route()),[]);
  assert.deepEqual(procurementRows(exact),[]);
  assert.deepEqual(procurementRows(route('417384','FR')).map(x=>x.eventKey),['public-award-signature']);
  assert.deepEqual(selectClaims(release,exact),[]);
  assert.deepEqual(evidenceExportRows(release,{...exact,page:'evidence'}),[]);
  assert.doesNotMatch(JSON.stringify(administrative),/https:\/\/|proof|legalName|coverage|address/);
});
