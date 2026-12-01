import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseRoute,routeHref,selectClaims,validateRelease,catalogueFileClaims} from '../src/model.ts';
const load=()=>JSON.parse(readFileSync('public/data/release.json','utf8'));
test('integrated release retains the reconciled and source-backed FDA decision',()=>{
  const r=validateRelease(load());
  assert.equal(r.claims[0].originalId,'K852848');
  assert.equal(r.claims[0].date,'1985-10-10');
  assert.equal(r.sources.find(s=>s.id===r.claims[0].sourceId).publisher,'US Food and Drug Administration');
  assert.match(r.claims[0].limit,/does not establish.*shipment/);
});
test('fail closed on missing evidence, unsafe source URL, inconsistent counts or impossible dates',()=>{
  for(const corrupt of [
    r=>r.claims[0].sourceId='unverified',
    r=>r.sources[0].url='javascript:alert(1)',
    r=>r.sources[0].url='https://other.example@www.accessdata.fda.gov',
    r=>r.sources[0].url='https://unsupported.example/record',
    r=>r.sources[0].contact_name='unexpected',
    r=>r.receipt.published++,
    r=>r.tradeCoverage.shipmentRowsInRelease++,
    r=>r.tradeCoverage.refusalGroupsReplayed++,
    r=>r.tradeCoverage.scopedRefusalReport.identities[0].fei='1111111111',
    r=>r.tradeCoverage.scopedRefusalReport.reconciled--,
    r=>r.tradeCoverage.scopedRefusalReport.identities[0].country='IE',
    r=>r.tradeCoverage.scopedRefusalReport.exactMatches++,
    r=>r.claims[0].date='1985-02-30',
    r=>r.claims.find(c=>c.id==='product-catalogue-br-58833').jurisdiction='BR',
    r=>r.claims.find(c=>c.id==='product-catalogue-br-58833').catalogueScope.language='English',
    r=>r.claims.find(c=>c.id==='product-catalogue-br-58833').locator='No page',
    r=>r.claims.find(c=>c.id==='product-catalogue-br-58833').catalogueScope.pdfPages=[99,21],
    r=>r.claims.find(c=>c.id==='product-catalogue-br-58833').catalogueScope.pdfPages=[21,21],
    r=>r.claims.find(c=>c.id==='product-catalogue-br-58833').catalogueScope.designation='TA-8V',
    r=>r.claims.find(c=>c.id==='product-catalogue-br-58833').catalogueScope.documentBody='unreviewed excerpt',
    r=>r.claims.find(c=>c.id==='product-catalogue-br-58833').relatedKey='58832',
    r=>r.claims.find(c=>c.id==='partner-sd-makes-58832').catalogueScope={edition:'2024',language:'Portuguese',publicationRegion:'Brazil'},
    r=>r.coverage[0].status='not_assessed',
    r=>r.claims.push(r.claims[0]),
  ]) {const r=load();corrupt(r);assert.throws(()=>validateRelease(r));}
});
test('search, jurisdiction and route are intersected; unsupported pages preserve safe filters',()=>{
  const r=validateRelease(load());
  assert.equal(selectClaims(r,parseRoute('#/products?q=american+bioproducts&country=US')).length,1);
  assert.equal(selectClaims(r,parseRoute('#/trade?q=american&country=US')).length,0);
  assert.equal(selectClaims(r,parseRoute('#/evidence?q=american&country=CA')).length,0);
  const product = selectClaims(r,parseRoute('#/products?q=00801'));
  const partners = selectClaims(r,parseRoute('#/partners?q=00801'));
  assert.equal(product.length,4);
  assert.equal(product.filter(c=>c.insertScope&&c.jurisdiction==='VN').length,1);
  assert.ok(product.filter(c=>!c.insertScope).every(c=>c.jurisdiction===null&&c.catalogueScope));
  assert.equal(partners.length,0);
  assert.equal(selectClaims(r,parseRoute('#/organization?q=00801&country=VN')).length,2);
  assert.equal(selectClaims(r,parseRoute('#/trade?q=00801')).length,0);
  assert.equal(r.claims.find(x=>x.id==='partner-stago-distributes-aggregometer').relatedKey,'');
  assert.deepEqual(parseRoute('#/bogus?q=K852848&country=invalid&record=%20'),{page:'overview',q:'K852848',jurisdiction:'',record:''});
});
test('refusal lines and receipt coverage are not shipment data',()=>{
  const r=validateRelease(load()); const rows=selectClaims(r,parseRoute('#/trade'));
  assert.equal(rows.length,2); assert.ok(rows.every(x=>x.grain==='FDA refusal line'&&x.relatedKey===''));
  assert.equal(r.tradeCoverage.shipmentMonthsWithUpstreamReceipts,67);
  assert.equal(r.tradeCoverage.shipmentRowsInRelease,0);
  assert.deepEqual(r.tradeCoverage.refusalMissing,['2014-2018','2019-2023']);
  const g=r.tradeCoverage.scopedRefusalReport;
  assert.equal(g.attempted,240); assert.equal(g.reconciled,240); assert.equal(g.linesScreened,4014);
  assert.deepEqual(g.identities.map(i=>i.fei),['3003565434','3009022753']);
});
test('shareable state round-trips punctuation and explicit record selection',()=>{
  const r={page:'products',q:'ABC & Co. #1',jurisdiction:'US',record:'fda-k852848-decision'};
  assert.deepEqual(parseRoute(routeHref(r)),r);
});

test('catalogue release admits exactly the supported edition observations without market claims',()=>{
  const r=validateRelease(load());
  const rows=r.claims.filter(c=>c.catalogueScope);
  assert.equal(rows.length,57);
  assert.equal(new Set(rows.map(c=>c.relatedKey)).size,30);
  for(const ref of ['00760','00797','00801','58832','58833'])assert.ok(rows.some(c=>c.relatedKey===ref));
  assert.deepEqual(Object.fromEntries(['na','en','br'].map(key=>[key,rows.filter(c=>c.sourceId==='doc-de-'+key).length])),{na:24,en:5,br:5});
  assert.ok(rows.every(c=>c.date===null&&c.jurisdiction===null&&c.relatedKey===c.originalId&&!c.facilityClaimId));
  assert.equal(selectClaims(r,parseRoute('#/products?q=Brazil')).length,5);
  assert.equal(selectClaims(r,parseRoute('#/products?q=Brazil&country=BR')).length,0);
  assert.equal(selectClaims(r,parseRoute('#/products?q=58833')).length,2);
  assert.equal(selectClaims(r,parseRoute('#/partners?q=58833')).length,0);
});

test('in-app catalogue file reader derives only admitted rows from one edition source',()=>{
  const r=validateRelease(load());
  const rows=catalogueFileClaims(r,'doc-de-br');
  assert.deepEqual(rows.map(c=>c.relatedKey),['00760','00797','00801','58832','58833']);
  const row=rows.find(c=>c.relatedKey==='58833');
  assert.equal(row.catalogueScope.designation,'TA-4V');
  assert.deepEqual(row.catalogueScope.pdfPages,[21]);
  assert.equal(row.locator,'PDF page(s) 21');
  assert.equal(row.catalogueScope.publicationRegion,'Brazil');
  assert.equal(row.jurisdiction,null);
  assert.ok(rows.every(c=>c.sourceId==='doc-de-br'&&c.topic==='products'));
  assert.deepEqual(catalogueFileClaims(r,'vn-declaration-651213'),[]);
  assert.deepEqual(catalogueFileClaims(r,'unknown-file'),[]);
});


test('external view excludes Stago group and unresolved entities while preserving scoped role facts',()=>{
  const r=validateRelease(load());
  const claim=id=>r.claims.find(c=>c.id===id);
  assert.deepEqual(selectClaims(r,parseRoute('#/partners')),[]);
  assert.equal(r.coverage.find(c=>c.topic==='partners').status,'not_assessed');
  assert.equal(claim('partner-tcoag-makes-00801').roleProfile.affiliationClaimId,'org-tcoag-de');
  assert.equal(claim('partner-stago-owns-device-00801').topic,'organization');
  assert.equal(claim('partner-sd-makes-58832').topic,'evidence');
  assert.equal(claim('partner-stago-distributes-aggregometer').roleProfile.affiliationSubject,'SD Innovation S.A.S.');
  assert.equal(claim('partner-stago-distributes-aggregometer').roleProfile.counterparty,'SD Innovation S.A.S.');
  assert.equal(claim('partner-stago-distributes-aggregometer').roleProfile.observedAs,'source-update');
  assert.equal(claim('partner-stago-distributes-aggregometer').relatedKey,'');
  assert.equal(claim('role-medigroup-authorization-2024').roleProfile.validUntil,'2025-12-31');
  assert.equal(claim('role-medigroup-submits-00801').roleProfile.validUntil,null);
  assert.equal(selectClaims(r,parseRoute('#/evidence?q=00801&country=VN')).length,4);
});

test('corporate event categories preserve date precision and reject invented externality or terms',()=>{
  const r=validateRelease(load());
  const byId=(release,id)=>release.claims.find(c=>c.id===id);
  assert.deepEqual(byId(r,'org-stago-instruments-merger').corporateProfile,{kind:'merger',date:'2007-04-30',through:null});
  assert.deepEqual(byId(r,'org-trinity-coagulation-assets').corporateProfile,{kind:'acquisition',date:'2010-04',through:null});
  assert.equal(byId(r,'org-trinity-coagulation-assets').jurisdiction,null);
  assert.match(byId(r,'org-trinity-coagulation-assets').locator,/Item 10, p\. 49/);
  assert.equal(byId(r,'org-tcoag-de').corporateProfile.date,null);
  assert.equal(byId(r,'stago-former-us-name').corporateProfile.through,'2000');
  for(const corrupt of [
    r=>{const c=byId(r,'partner-sd-makes-58832');c.topic='partners';c.roleProfile.affiliation='external-verified';r.coverage.find(x=>x.topic==='partners').status='pilot';},
    r=>{const c=byId(r,'partner-tcoag-makes-00801');c.topic='partners';c.roleProfile.affiliation='external-verified';c.roleProfile.affiliationClaimId=null;},
    r=>{byId(r,'partner-stago-distributes-aggregometer').roleProfile.affiliationSubject='Diagnostica Stago S.A.S.';},
    r=>{byId(r,'partner-stago-owns-device-00801').roleProfile.actor='SD Innovation S.A.S.';},
    r=>{byId(r,'role-medigroup-submits-00801').roleProfile.validUntil='2028-12-31';},
    r=>{byId(r,'role-medigroup-authorization-2024').roleProfile.validFrom='2024-10-25';},
    r=>{byId(r,'org-trinity-coagulation-assets').corporateProfile.kind='merger';},
    r=>{byId(r,'org-trinity-coagulation-assets').corporateProfile.date='2010-04-01';},
    r=>{byId(r,'org-trinity-coagulation-assets').jurisdiction='US';},
    r=>{byId(r,'org-tcoag-de').corporateProfile.date='2012';},
    r=>{byId(r,'org-tcoag-de').sourceId='stago-group';},
    r=>{delete byId(r,'partner-tcoag-makes-00801').roleProfile;},
  ]){const changed=load();corrupt(changed);assert.throws(()=>validateRelease(changed));}
});

test('Türkiye corporate chronology and Saudi alerts keep separate source, time and grain',()=>{
  const r=validateRelease(load());
  const tr=selectClaims(r,parseRoute('#/organization?country=TR'));
  assert.equal(tr.length,3);
  const byId=id=>tr.find(c=>c.id===id);
  assert.equal(byId('org-tr-albio-prior-distribution').corporateProfile.date,null);
  assert.equal(byId('org-tr-direct-operations-2016').corporateProfile.date,'2016');
  assert.deepEqual(byId('org-tr-albio-subsidiary-2017').corporateProfile,{kind:'subsidiary',date:'2017-12',through:null});
  assert.equal(new Set(tr.map(c=>c.sourceId)).size,2);
  const sa=selectClaims(r,parseRoute('#/evidence?country=SA&q=STA+Liatest+D-Di+Plus'));
  assert.deepEqual(sa.map(c=>[c.originalId,c.date,c.marketEvidence.alertNumber]),[
    ['SA-07-09-25-1038','2025-09-14',11],['SA-09-02-26-1249','2026-02-15',2],
  ]);
  assert.ok(sa.every(c=>c.relatedKey===''&&c.marketEvidence.affiliation==='unverified'&&
    c.marketEvidence.combinedRole==='Authorized Representative / Importer'&&
    r.sources.find(s=>s.id===c.sourceId).sha256.length===64));
  for(const page of ['partners','trade','products'])assert.equal(selectClaims(r,parseRoute('#/'+page+'?country=SA')).length,0);
  const notice=(r,id='evidence-sfda-sa-07-09-25-1038')=>r.claims.find(c=>c.id===id);
  for(const corrupt of [
    r=>{notice(r).marketEvidence.combinedRole='Importer';},
    r=>{notice(r).topic='partners';r.coverage.find(c=>c.topic==='partners').status='pilot';},
    r=>{notice(r).marketEvidence.affiliation='external-verified';},
    r=>{notice(r).marketEvidence.entityAsListed=notice(r,'evidence-sfda-sa-09-02-26-1249').marketEvidence.entityAsListed;},
    r=>{notice(r).relatedKey='00801';},
    r=>{notice(r).date='2025-09-07';},
    r=>{notice(r).marketEvidence.validFrom='2025-09-14';},
    r=>{r.sources.find(s=>s.id==='sfda-wu2608').sha256='a'.repeat(64);},
    r=>{notice(r,'org-tr-albio-subsidiary-2017').corporateProfile.kind='historical-name';},
  ]){const changed=load();corrupt(changed);assert.throws(()=>validateRelease(changed));}
});

test('AccessGUDID identities preserve leading zero, version and grain, not commercial catalogue rows',()=>{
  const r=validateRelease(load());
  const ids=selectClaims(r,parseRoute('#/products?q=87111&country=US'));
  assert.equal(ids.length,2);
  assert.deepEqual(ids.map(c=>c.udiScope.model).sort(),['V7','V8']);
  assert.deepEqual(ids.map(c=>c.originalId).sort(),['03607450000030','03607450871111']);
  assert.ok(ids.every(c=>c.udiScope.catalogNumber==='87111'&&!c.catalogueScope&&!c.facilityClaimId));
  assert.equal(selectClaims(r,parseRoute('#/trade?q=87111')).length,0);
  assert.equal(selectClaims(r,parseRoute('#/products?q=87111&country=FR')).length,0);
  const mutate=(fn)=>{const copy=structuredClone(r);fn(copy.claims.find(c=>c.originalId==='03607450000030'),copy);assert.throws(()=>validateRelease(copy));};
  mutate(c=>c.udiScope.model='V7');
  mutate(c=>c.udiScope.manufacturingSite='unknown');
  mutate(c=>c.originalId='3607450000030');
  mutate(c=>c.relatedKey='86765');
  mutate(c=>c.udiScope=undefined);
  mutate((c,a)=>a.sources.find(s=>s.id===c.sourceId).sha256='0'.repeat(64));
});

test('combined source lanes retain separate identity, market role, corporate and catalogue grains',()=>{
  const r=validateRelease(load());
  const lookup=(fragment)=>selectClaims(r,parseRoute(fragment));
  const di=lookup('#/products?q=87111&country=US');
  const sa=lookup('#/evidence?q=STA+Liatest+D-Di+Plus&country=SA');
  const tr=lookup('#/organization?country=TR');
  const catalogue=lookup('#/products?q=00801').filter(c=>c.catalogueScope);
  assert.equal(di.length,2);
  assert.ok(di.every(c=>c.udiScope&&!c.marketEvidence&&!c.catalogueScope));
  assert.equal(sa.length,2);
  assert.ok(sa.every(c=>c.marketEvidence.kind==='sfda-combined-role'&&!c.udiScope&&!c.relatedKey));
  assert.equal(tr.length,3);
  assert.ok(tr.every(c=>c.marketEvidence.kind==='corporate-history'&&!c.udiScope));
  assert.equal(catalogue.length,3);
  assert.ok(catalogue.every(c=>c.catalogueScope&&!c.marketEvidence&&!c.udiScope));
  assert.equal(lookup('#/partners').length,0);
  assert.equal(lookup('#/trade?q=87111').length,0);
  assert.equal(lookup('#/products?q=STA+Liatest+D-Di+Plus&country=SA').length,0);
});

test('FDA decision scope is exact, dated and not a commercial/product-trade match',()=>{
  const r=validateRelease(load());
  const d=selectClaims(r,parseRoute('#/products?country=US&q=JPA')).filter(c=>c.decisionScope);
  assert.equal(d.length,8);
  assert.equal(new Set(d.map(c=>c.originalId)).size,8);
  const exact=d.find(c=>c.originalId==='K212183');
  assert.equal(exact.decisionScope.decisionDate,'2023-06-07');
  assert.equal(exact.decisionScope.decisionCode,'SESE');
  assert.ok(d.every(c=>!c.relatedKey&&!c.facilityClaimId&&!c.udiScope&&!c.catalogueScope));
  assert.equal(selectClaims(r,parseRoute('#/trade?q=K212183')).length,0);
  assert.equal(selectClaims(r,parseRoute('#/products?country=FR&q=K212183')).length,0);
  for(const corrupt of [
    c=>c.finding='An approved product currently on the market.', c=>c.decisionScope.decisionCode='PMA',
    c=>c.decisionScope.applicant='Diagnostica Stago, Inc.', c=>c.relatedKey='87111', c=>delete c.decisionScope,
  ]){
    const copy=load();corrupt(copy.claims.find(c=>c.originalId==='K212183'));assert.throws(()=>validateRelease(copy));
  }
});

test('catalogue order references retain edition, exact page and trade/regulatory separation',()=>{
  const r=validateRelease(load());
  const rows=r.claims.filter(c=>c.id.startsWith('product-catalogue-order-'));
  assert.equal(rows.length,44);
  assert.equal(new Set(rows.map(c=>c.relatedKey)).size,25);
  assert.equal(rows.filter(c=>c.catalogueScope.edition==='2024').length,23);
  assert.equal(rows.filter(c=>c.catalogueScope.edition==='2025').length,21);
  assert.equal(catalogueFileClaims(r,'doc-de-na').length,24);
  assert.equal(catalogueFileClaims(r,'doc-de-us-hosted-2024').length,23);
  const micro=r.claims.find(c=>c.id==='product-catalogue-order-2025-00741');
  assert.equal(micro.catalogueScope.publicationRegion,'North America');
  assert.deepEqual(micro.catalogueScope.pdfPages,[5,10,13]);
  assert.ok(rows.every(c=>c.catalogueScope&&c.jurisdiction===null&&c.date===null&&!c.decisionScope&&!c.udiScope&&!c.facilityClaimId));
  assert.ok(rows.every(c=>!r.claims.some(x=>x.udiScope&&x.relatedKey===c.relatedKey)));
  assert.equal(selectClaims(r,parseRoute('#/products?q=00741&country=US')).length,0);
  assert.equal(selectClaims(r,parseRoute('#/trade?q=00741')).length,0);
  assert.equal(rows.filter(c=>c.relatedKey==='59022').length,1);
  for(const corrupt of [c=>c.catalogueScope.pdfPages=[4],c=>c.jurisdiction='US',c=>c.limit='Currently authorized.',c=>{delete c.catalogueScope;}]) {
    const copy=load();corrupt(copy.claims.find(c=>c.id===micro.id));assert.throws(()=>validateRelease(copy));
  }
});

test('Vietnam insert evidence is exact indexed-only and cannot become a role, declaration or shipment',()=>{
  const r=validateRelease(load());
  const source=r.sources.find(s=>s.id==='vn-indexed-equipment-insert-36680061');
  assert.equal(source.sha256,null);
  assert.equal(source.accessMethod,'official-index');
  const rows=r.claims.filter(c=>c.insertScope);
  assert.deepEqual(rows.map(c=>[c.relatedKey,c.insertScope.page,c.insertScope.visibleSignatureDate]),[['39430',6,'2022-11-02'],['00797',8,null],['00801',10,null]]);
  for(const row of rows){
    assert.equal(row.jurisdiction,'VN');
    assert.equal(row.date,null);
    assert.ok(!row.udiScope&&!row.catalogueScope&&!row.roleProfile&&!row.facilityClaimId);
    assert.ok(r.claims.some(c=>c.catalogueScope&&c.relatedKey===row.relatedKey));
  }
  assert.equal(selectClaims(r,parseRoute('#/products?q=39430&country=VN')).length,1);
  assert.equal(selectClaims(r,parseRoute('#/trade?q=39430')).length,0);
  for(const modify of [
    c=>c.insertScope.page=8,c=>c.insertScope.component='Different material',c=>c.date='2015-01-01',
    c=>c.originalId='531774',c=>c.topic='partners',
    (_,s)=>{s.accessMethod='original-bytes';s.sha256='a'.repeat(64);}
  ]){
    const copy=load();
    modify(copy.claims.find(c=>c.id==='product-vn-indexed-insert-39430'),copy.sources.find(s=>s.id===source.id));
    assert.throws(()=>validateRelease(copy));
  }
});
