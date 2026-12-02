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
      assert.deepEqual(Object.keys(source).sort(),['type','date','dateMeaning','locator'].sort());
      assert.ok(source.type&&source.dateMeaning&&source.locator);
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
  const france=references('fr-sd-innovation').filter(x=>x.type.startsWith('INSEE'));
  assert.equal(france.length,2);
  assert.match(france[0].locator,/451465231/);
  assert.match(france[1].locator,/993815505.*not a role match/);
  assert.match(references('vn-medigroup-vietnam')[2].type,/official index, not an original/);
  assert.match(rows.find(x=>x.id==='fi-triolab-oy').hold,/lapsed.*not verified current legal control/);
});
