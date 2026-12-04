import assert from 'node:assert/strict';
import test from 'node:test';
import audit from '../docs/audits/ordinary-fda-filing-decision-links.json' with {type:'json'};
import release from '../public/data/release.json' with {type:'json'};
import {filedApplicationHref,filedApplicationReference} from '../src/fda-filed-application-reference.ts';
import {directoryFilingName,readDirectoryFilingTarget} from '../src/stago-listing-directory-bridge.ts';
import {facilityArchive,selectFacilityEvidence} from '../src/fda-facility-evidence.ts';
import {selectFdaListingEvidence} from '../src/fda-listing-evidence.ts';

function verifiedTargets(){
  const route={page:'organization',jurisdiction:'US',record:'',q:''};
  return selectFacilityEvidence(route).flatMap(facility=>{
    const evidence=selectFdaListingEvidence(facility,facilityArchive.sha256);
    if(!evidence)return [];
    const exact={...route,record:facility.id};
    return audit.rows.flatMap(row=>{
      const target=readDirectoryFilingTarget('#/organization?country=US&record='+facility.id+
        '&at-fda-filing-name='+row.proprietaryNameId,exact,facility,evidence);
      return target?[{row,target,evidence}]:[];
    });
  });
}

test('all 34 reverse links still verify; positive links match existing historical JPA claims exactly',()=>{
  const targets=verifiedTargets();
  const related=new Set(), decisions=new Set();
  let positives=0, unavailable=0, blank=0;
  assert.equal(targets.length,34);
  for(const {row,target,evidence} of targets){
    assert.equal(target.directoryId,row.directoryId);
    assert.equal(directoryFilingName(row.directoryId),row.proprietaryNameId);
    const link=filedApplicationReference(target,evidence.packagedOn);
    if(!row.decision){
      assert.equal(link,undefined);
      if(row.submittedApplication)unavailable++;else blank++;
      continue;
    }
    positives++;
    related.add(row.registrationListingId+':'+row.submittedApplication);
    decisions.add(link.claimId);
    assert.equal(link.application,row.submittedApplication);
    assert.equal(link.claimId,row.decision.existingClaimId);
    const matches=release.claims.filter(claim=>claim.id===link.claimId);
    assert.equal(matches.length,1);
    const [claim]=matches;
    assert.equal(link.hash,'#/products?country=US&record='+claim.id);
    assert.equal(claim.grain,'FDA 510(k) decision');
    assert.equal(claim.topic,'products');
    assert.equal(claim.jurisdiction,'US');
    assert.equal(claim.originalId,link.application);
    assert.equal(claim.decisionScope.kNumber,link.application);
    assert.equal(claim.decisionScope.productCode,'JPA');
    assert.equal(claim.decisionScope.recordNumber,row.decision.archiveRow);
    assert.equal(claim.decisionScope.decisionDate,row.decision.documentedDate);
    assert.equal(link.decisionDate,claim.date);
  }
  assert.deepEqual({positives,unavailable,blank,relationships:related.size,decisions:decisions.size},
    {positives:20,unavailable:7,blank:7,relationships:12,decisions:7});
});

test('same name cannot substitute wrong ids, code, or source vintage; Pages share URL strips outer query',()=>{
  const {target,evidence}=verifiedTargets().find(x=>x.row.decision);
  const check=(t,day=evidence.packagedOn)=>filedApplicationReference(t,day);
  for(const wrong of [
    {...target,directoryId:'registration-index-0011'},
    {...target,row:{...target.row,id:'882059'}},
    {...target,label:{...target.label,id:'4706601'}},
    {...target,row:{...target.row,productCode:'GGN'}},
  ])assert.equal(check(wrong),undefined);
  assert.equal(check(target,'2026-12-01'),undefined);
  const hash=check(target).hash;
  const path=new URL('https://example.invalid/TradeIntelligence/?private=discard');
  assert.equal(filedApplicationHref(hash,path),'https://example.invalid/TradeIntelligence/'+hash);
  assert.equal(filedApplicationHref(hash,new URL('https://example.invalid/TradeIntelligence/')),hash);
});
