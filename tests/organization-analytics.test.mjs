import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {parseRoute,routeHref,selectClaims,validateRelease} from '../src/model.ts';
import {selectOrganizationAnalytics} from '../src/organization-analytics.ts';

const canonical=validateRelease(JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url))));
const org=parseRoute('#/organization');
const view=(r=org,visible)=>selectOrganizationAnalytics(canonical,r,visible);

test('typed corporate date semantics reconcile once, preserving exact and unknown precision',()=>{
  const r=view();
  assert.equal(r.dated.length,14);assert.equal(r.undated.length,5);
  assert.equal(r.bands.reduce((n,b)=>n+b.count,0),19);
  assert.equal(r.affiliationObservations.length,7);
  assert.ok(r.undated.every(o=>o.date.value===null&&o.date.precision==='not stated'));
  const rows=new Map([...r.dated,...r.undated].map(x=>[x.claimId,x]));
  const dates={
    'stago-former-us-name':['1985','2000','year','Company-reported historical name years'],
    'org-trinity-coagulation-assets':['2010-04',null,'month','Seller-reported transaction month'],
    'org-stago-instruments-merger':['2007-04-30',null,'day','Court-recorded merger day'],
    'org-stago-ownership-negotiations-2025':['2025-12-11',null,'day','Negotiation announcement day'],
    'org-stago-ownership-authorization-2026':['2026-02-11',null,'day','Competition authorization day'],
    'org-stago-ownership-purchase-reported-2026':['2026-04-29',null,'day','Published purchase announcement day'],
    'org-stago-ownership-shareholders-2026':['2026',null,'year','Company-reported ownership-change year'],
    'org-tr-albio-subsidiary-2017':['2017-12',null,'month','Month of company subsidiary statement'],
    'org-tcoag-de':[null,null,'not stated','Timing not stated in selected evidence'],
  };
  for(const [id,expected] of Object.entries(dates))assert.deepEqual(Object.values(rows.get(id).date),expected,id);
  const sources=new Map(canonical.sources.map(x=>[x.id,x]));
  for(const row of rows.values()){
    const source=canonical.claims.find(c=>c.id===row.claimId);
    assert.deepEqual(row.source,{id:source.sourceId,locator:source.locator,
      title:sources.get(source.sourceId).title,publisher:sources.get(source.sourceId).publisher});
    assert.equal(parseRoute(row.href).record,source.id);
    assert.equal(row.outsideFilter,false);
  }
  assert.deepEqual(r.currentDirectLegalParent,{status:'not established'});
  assert.deepEqual(r.physicalSiteCount,{status:'not measured'});
});

test('role relationships only use existing explicit links; addresses, affiliation and external candidates do not merge',()=>{
  const {roles,addresses}=view();
  assert.deepEqual(addresses.map(a=>a.claimId),['stago-lemgo-site']);
  assert.deepEqual(roles.map(a=>[a.claimId,a.affiliation.claimId,a.address?.claimId]),[
    ['partner-tcoag-makes-00801','org-tcoag-de','stago-lemgo-site'],
    ['partner-stago-owns-device-00801','org-stago-fr',undefined],
  ]);
  assert.ok(roles.every(r=>r.observed.value==='2026-04-29'&&r.observed.meaning==='Filing date as recorded'));
  const vn=view(parseRoute('#/organization?country=VN'));
  assert.deepEqual([vn.dated.length,vn.undated.length,vn.addresses.length,vn.roles.length],[0,0,0,2]);
  assert.deepEqual(vn.roles.map(x=>[x.affiliation.href,x.affiliation.outsideFilter,x.address?.href,x.address?.outsideFilter]),[
    ['#/organization?country=DE&record=org-tcoag-de',true,'#/organization?country=DE&record=stago-lemgo-site',true],
    ['#/organization?country=FR&record=org-stago-fr',true,undefined,undefined],
  ]);
  const de=view(parseRoute('#/organization?country=DE'));
  assert.deepEqual([de.dated.length,de.undated.length,de.addresses.length,de.roles.length],[0,1,1,0]);
  assert.equal(de.addresses[0].href,'#/organization?country=DE&record=stago-lemgo-site');
  const changed=structuredClone(canonical);
  changed.claims.find(x=>x.id==='partner-tcoag-makes-00801').facilityClaimId='org-tcoag-de';
  assert.equal(selectOrganizationAnalytics(changed,org).roles[0].address,null);
  changed.claims.find(x=>x.id==='partner-tcoag-makes-00801').roleProfile.affiliationClaimId='org-trinity-coagulation-assets';
  assert.equal(selectOrganizationAnalytics(changed,org).roles.some(x=>x.claimId==='partner-tcoag-makes-00801'),false);
});

test('canonical query/country selectors bound every chart, table and route; no alternate export claims',()=>{
  const narrowed=parseRoute('#/organization?q=Tcoag');
  const r=view(narrowed);
  assert.deepEqual([r.dated.length,r.undated.length,r.addresses.length,r.roles.length],[1,1,0,1]);
  assert.equal(r.roles[0].affiliation.href,'#/organization?q=Tcoag&record=org-tcoag-de');
  assert.equal(r.roles[0].affiliation.outsideFilter,false);
  assert.equal(r.roles[0].address.outsideFilter,true);
  const fake={...canonical.claims[0],id:'org-made-up'};
  const limited=view(narrowed,[canonical.claims.find(c=>c.id==='org-tcoag-de'),fake]);
  assert.deepEqual(limited.undated.map(x=>x.claimId),['org-tcoag-de']);
  assert.equal(limited.roles.length,0);
  const none=view(parseRoute('#/organization?q=2030-no-observation'));
  for(const key of ['dated','undated','bands','affiliationObservations','addresses','roles'])assert.equal(none[key].length,0,key);
  for(const hash of ['#/partners','#/products','#/evidence','#/organization?record=org-tcoag-de'])assert.equal(view(parseRoute(hash)),undefined);
  assert.equal(evidenceExportRows(canonical,parseRoute('#/evidence')).length,122);
  assert.equal(selectClaims(canonical,parseRoute('#/partners')).length,0);
});


test('the dashboard can preserve its separate geographic context without filtering corporate evidence',()=>{
  const route=parseRoute('#/organization?country=VN');
  const unadorned=view(route);
  const geographyAware=selectOrganizationAnalytics(canonical,route,undefined,target=>routeHref(target)+'&geo=CH');
  assert.equal(geographyAware.roles.length,unadorned.roles.length);
  assert.equal(geographyAware.roles[0].address.href,'#/organization?country=DE&record=stago-lemgo-site&geo=CH');
  assert.equal(geographyAware.roles[0].address.outsideFilter,true);
  assert.deepEqual(geographyAware.dated,unadorned.dated);
  assert.equal(geographyAware.addresses.length,0);
});

test('reciprocal witnesses preserve exact targets and strip search from public VN finding URLs',()=>{
  const de=parseRoute('#/organization?country=DE');
  const links=selectOrganizationAnalytics(canonical,de,undefined,target=>routeHref(target)+'&geo=CH').reciprocal;
  assert.deepEqual([...links].map(([anchor,[link]])=>[anchor,link.claimId,link.assertion,link.href,link.outsideFilter]),[
    ['org-tcoag-de','partner-tcoag-makes-00801','affiliation witness',
      '#/organization?country=VN&record=partner-tcoag-makes-00801&geo=CH',true],
    ['stago-lemgo-site','partner-tcoag-makes-00801','reported address witness',
      '#/organization?country=VN&record=partner-tcoag-makes-00801&geo=CH',true],
  ]);
  const scoped=view(parseRoute('#/organization?q=Tcoag&country=DE')).reciprocal;
  assert.deepEqual([...scoped.keys()],['org-tcoag-de']);
  assert.equal(scoped.get('org-tcoag-de')[0].href,'#/organization?country=VN&record=partner-tcoag-makes-00801');
  const fr=view(parseRoute('#/organization?country=FR')).reciprocal;
  assert.deepEqual([...fr].map(([anchor,[link]])=>[anchor,link.claimId,link.source.locator]),[
    ['org-stago-fr','partner-stago-owns-device-00801','Device owner and product fields'],
  ]);
  assert.equal(view(parseRoute('#/organization?country=VN')).reciprocal.size,0);
  assert.equal(view(parseRoute('#/organization?q=unrelated-work-term')).reciprocal.size,0);
  assert.equal(view(org).reciprocal.size,3);
});
test('wrong kind, adjacent same-document actors, source and accession cannot create new reverse references',()=>{
  const changed=(edit)=>{
    const mod=structuredClone(canonical);
    const lookup=id=>mod.claims.find(c=>c.id===id);
    edit(lookup,mod);
    return selectOrganizationAnalytics(mod,org).reciprocal;
  };
  const t='partner-tcoag-makes-00801';
  assert.equal(changed(find=>{find(t).roleProfile.affiliationClaimId='org-stago-fr'}).size,1);
  assert.equal(changed(find=>{find(t).roleProfile.actor='Diagnostica Stago S.A.S.'}).size,1);
  assert.equal(changed(find=>{find(t).originalId='632786'}).size,1);
  assert.equal(changed(find=>{find(t).facilityClaimId='org-tcoag-de'}).has('stago-lemgo-site'),false);
  assert.equal(changed(find=>{find('org-tcoag-de').corporateProfile.kind='group-affiliation'}).size,1);
  assert.equal(changed((_,release)=>{release.sources.find(s=>s.id==='vn-declaration-632785').accessMethod='original-bytes'}).size,0);
  const narrow=selectOrganizationAnalytics(canonical,org,[canonical.claims.find(c=>c.id==='org-tcoag-de')]);
  assert.deepEqual([...narrow.reciprocal.keys()],['org-tcoag-de']);
  const rows=evidenceExportRows(canonical,parseRoute('#/evidence'));
  const mdall=rows.filter(r=>r.reported_grain==='Health Canada MDALL licence–device pair');
  assert.equal(mdall.length,12);
  assert.ok(mdall.every(r=>r.topic==='products'&&r.jurisdiction==='CA'));
  assert.equal(rows.length-mdall.length,110);
});
