import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {hemosonicsCompletion} from '../src/hemosonics-completion.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const receipt=load('../lanes/b-i-hemosonics-completion/receipt.json');
const runtime=load('../lanes/b-i-hemosonics-reader/runtime.json');
const release=validateRelease(load('../public/data/release.json'));
const route=parseRoute('#/organization?q=HemoSonics&record=org-hemosonics');
const c=release.claims.find(x=>x.id===route.record);
const s=release.sources.find(x=>x.id===c.sourceId);

test('only the exact reviewed completion exhibit and provenance are projected',()=>{
  const {companyAnnouncement:a,advisorCorroboration:b,priorYearOnlyMilestone:m}=receipt.projection;
  const company=receipt.sources['hemosonics.html'],advisor=receipt.sources['advisor.pdf'];
  const pin=({capturedAtUtc,sha256})=>({retrievedUtc:capturedAtUtc,sha256});
  assert.deepEqual(runtime,{
    releaseAnchor:{claimId:m.existingClaimId,sourceId:m.sourceId,year:m.reportedYear},
    statement:{publisher:'HemoSonics',groupAsNamed:a.groupAsNamed,targetAsNamed:a.targetAsNamed,
      announcedOn:a.announcementDate,locator:a.locator,exactLegalClosingDate:null,
      exactLegalBuyerVehicle:null,url:company.url,captures:company.captures.map(pin)},
    advisor:{publisher:'Ferghana Partners',physicalPage:b.physicalPage,locator:b.locator,url:advisor.url,capture:pin(advisor.captures[0])},
  });
  assert.deepEqual(hemosonicsCompletion(route,c,s),runtime);
  assert.equal(a.exactLegalClosingDate,null);
  assert.equal(a.exactLegalBuyerVehicle,null);
  assert.equal(c.date,null);
  assert.equal(c.corporateProfile.date,'2017');
  assert.equal(s.sha256,null); // The prior year-only canonical source has not been repinned.
  assert.ok(!release.sources.some(x=>x.url===company.url||x.url===advisor.url));
  assert.deepEqual(selectClaims(release,parseRoute('#/evidence?q=2017-05-30')),[]);
  assert.deepEqual(evidenceExportRows(release,parseRoute('#/evidence?q=2017-05-30')),[]);
  assert.ok(evidenceExportRows(release,parseRoute('#/evidence?q=HemoSonics'))
    .some(row=>row.claim_id===c.id&&!JSON.stringify(row).includes('2017-05-30')));
});

test('other routes, corporate records, years, sources, and current scope fail closed',()=>{
  for(const wrong of [{page:'evidence'},{page:'partners'},{record:''},{record:'org-tcoag-ie'},{jurisdiction:'US'}]){
    assert.equal(hemosonicsCompletion({...route,...wrong},c,s),undefined);
  }
  for(const wrong of [{id:'org-tcoag-ie'},{date:'2017-05-30'},{grain:'Current ownership'},
    {corporateProfile:{kind:'acquisition',date:'2017-05-30',through:null}},{facilityClaimId:'stago-lemgo-site'},{sourceId:'alternate'}]){
    assert.equal(hemosonicsCompletion(route,{...c,...wrong},s),undefined);
  }
  for(const wrong of [{id:'alternate'},{url:'https://example.org/unknown'},{publisher:'Unknown'},{rights:'unknown'},{sha256:'0'.repeat(64)}]){
    assert.equal(hemosonicsCompletion(route,c,{...s,...wrong}),undefined);
  }
});
