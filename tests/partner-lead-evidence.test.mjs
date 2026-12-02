import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {partnerLeadCoverageFor,partnerLeadReceiptHref} from '../src/partner-lead-evidence.ts';

const url=(relative)=>new URL(relative,import.meta.url);
const receipt=JSON.parse(readFileSync(url('../lanes/h-external-role-cohort/qualification-receipt.json'),'utf8'));
const canonical=JSON.parse(readFileSync(url('../public/data/release.json'),'utf8'));
const scope={page:'evidence',q:'',jurisdiction:'',record:''};

test('supplementary role review checks exactly the pinned held cohort with no canonical changes',()=>{
  const projection=partnerLeadCoverageFor(scope);
  assert.equal(projection.sourceCommit,'3adb1698af55f662b1f98a00215190a064a41642');
  assert.equal(projection.qualified,receipt.admittedTradingPartnerCount);
  assert.equal(projection.qualified,0);
  assert.equal(projection.leads.length,receipt.reviewedLeadCount);
  assert.deepEqual(projection.leads.map(r=>r.id),receipt.leads.map(r=>r.id));
  for(const [i,lead] of projection.leads.entries()){
    assert.deepEqual(Object.keys(lead).sort(),['id','name','context','role','hold','next','sources'].sort());
    assert.ok(lead.hold&&lead.next&&lead.sources.length>=2);
    for(const date of receipt.leads[i].roleDates) assert.ok(lead.sources.some(source=>source.date===date));
    for(const source of lead.sources){
      const fields=['publisher','type','access','date','dateMeaning','locator'];
      if(source.portal)fields.push('portal');
      if(source.canonicalSourceId)fields.push('canonicalSourceId');
      assert.deepEqual(Object.keys(source).sort(),fields.sort());
      assert.ok(source.publisher&&source.type&&source.dateMeaning&&source.locator);
      assert.ok(['original-bytes','official-index','first-party-record'].includes(source.access));
    }
  }
  const canonicalIds=new Set(canonical.claims.map(claim=>claim.id));
  assert.ok(projection.leads.every(lead=>!canonicalIds.has(lead.id)));
});

test('role review is fixed supporting evidence, not filtered results or a Trading Partners list',()=>{
  for(const patch of [{page:'partners'},{page:'organization'},{q:'MediServ'},{jurisdiction:'VN'},{record:'role-medigroup-authorization-2024'}]){
    assert.equal(partnerLeadCoverageFor({...scope,...patch}),undefined);
  }
  assert.match(partnerLeadReceiptHref,/\/3adb1698af55f662b1f98a00215190a064a41642\/docs\/lanes\/h-external-role-qualification-cohort\.md$/);
});

test('bounds explicit French same-name, Vietnam official index and Triolab lapsed filing controls',()=>{
  const rows=partnerLeadCoverageFor(scope).leads;
  const references=id=>rows.find(x=>x.id===id).sources;
  const france=references('fr-sd-innovation').filter(x=>x.publisher==='INSEE Sirene');
  assert.equal(france.length,2);
  assert.match(france[0].locator,/451465231/);
  assert.match(france[1].locator,/993815505.*not a role match/);
  assert.match(rows.find(x=>x.id==='fr-sd-innovation').hold,/Frouard registration is an administrative lead.*link.*has not been verified/);
  assert.equal(references('vn-medigroup-vietnam')[2].access,'official-index');
  assert.match(rows.find(x=>x.id==='fi-triolab-oy').hold,/lapsed.*not verified current legal control/);
});


test('published source attribution and evidence grades agree with exact canonical pins',()=>{
  const byId=new Map(canonical.sources.map(source=>[source.id,source]));
  const rows=partnerLeadCoverageFor(scope).leads;
  const anchored=rows.flatMap(row=>row.sources).filter(source=>source.canonicalSourceId);
  assert.deepEqual(anchored.map(o=>o.canonicalSourceId),[
    'vn-annex-70516871','vn-declaration-632785','sd-aggregometer','vn-declaration-651213'
  ]);
  for(const source of anchored){
    const pin=byId.get(source.canonicalSourceId);
    assert.equal(source.portal?source.publisher+' via '+source.portal:source.publisher,pin.publisher);
    assert.equal(source.access,pin.accessMethod);
    if(source.access==='official-index')assert.equal(pin.sha256,null);
  }
  const ted=rows.find(row=>row.id==='fi-triolab-oy').sources[0];
  assert.match(ted.publisher,/Publications Office of the European Union.*Tenders Electronic Daily/);
  assert.match(ted.locator,/TED 136730-2026 \(OJ S 40\/2026\)/);
});
