import assert from 'node:assert/strict';
import test from 'node:test';
import {buildEvidencePathCases,inventory,release,representativePaths} from './support/canonical-evidence-paths.mjs';

test('all 37 canonical source IDs and 107 claims partition into 18 reviewed source classes',()=>{
  assert.equal(representativePaths.length,18);
  assert.equal(release.sources.length,37);
  assert.equal(release.claims.length,107);
  assert.equal(release.sources.filter(source=>source.accessMethod==='original-bytes').length,24);
  assert.equal(release.sources.filter(source=>source.accessMethod==='official-index').length,6);
  assert.equal(release.sources.filter(source=>source.accessMethod==='first-party-record').length,7);
  assert.ok(release.sources.every(source=>source.rights==='link-only'));
  assert.deepEqual(inventory.classes.flatMap(group=>group.sourceIds).sort(),release.sources.map(s=>s.id).sort());
});

test('changed release and unclassified, duplicate or unapproved sources fail closed',()=>{
  assert.throws(()=>buildEvidencePathCases(inventory,release,{sha256:'0'.repeat(64)}),/fingerprint changed/);
  for(const [change,error] of [
    [groups=>groups.splice(3,1),/unclassified canonical sources: stago-rd/],
    [groups=>groups[2].sourceIds.push('stago-history-us'),/duplicate classification/],
    [groups=>groups[3].sourceIds.push('supporting-sidecar'),/unknown or orphan source/],
    [groups=>groups[3].accessMethod='original-bytes',/access or rights mismatch/],
    [groups=>groups[0].representative.claimId='org-tcoag-ie',/foreign representative/],
    [groups=>groups[0].representative.entryRoute='#/products?q=not-a-match&country=US',/not in pinned route scope/],
    [groups=>groups[0].representative.dateValue='',/empty date/],
  ]){
    const changed=structuredClone(inventory);
    change(changed.classes);
    assert.throws(()=>buildEvidencePathCases(changed,release),error);
  }
});
