import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {validateRelease} from '../src/model.ts';
import {ownershipClaims,ownershipSources} from '../src/ownership-history.ts';

const read=(path)=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const release=()=>read('../public/data/release.json');
test('ownership separates proposal, authorization, party-reported purchase and year-only ownership',()=>{
  const r=validateRelease(release());
  assert.equal(ownershipClaims.length,4);
  assert.deepEqual(ownershipClaims.map(c=>[c.grain,c.corporateProfile.date,c.corporateProfile.through,c.jurisdiction]),[
    ['Negotiation announcement','2025-12-11',null,null],
    ['Competition authorization','2026-02-11',null,'FR'],
    ['Party-reported purchase','2026-04-29',null,null],
    ['Company-reported shareholder history','2026',null,null],
  ]);
  assert.deepEqual(r.claims.filter(c=>c.corporateProfile?.kind==='ownership-history'),ownershipClaims);
  assert(r.claims.filter(c=>c.topic==='partners').length===0);
  assert(ownershipClaims.every(c=>c.relatedKey===''&&c.facilityClaimId===''&&c.date===null&&!c.roleProfile));
  const evidence=read('../lanes/b-parent/source-receipt.json').reviewed;
  assert.equal(evidence.length,6);
  assert.deepEqual(evidence.filter(x=>x.admission==='release-source').map(x=>x.releaseSource),ownershipSources);
  assert(evidence.every(x=>x.byteLength>0&&/^[a-f0-9]{64}$/.test(x.releaseSource.sha256)));
  assert(ownershipSources.length===new Set(ownershipSources.map(s=>s.url)).size);
});
test('corporate evidence fails closed on scope, metadata, unauthorized edges or new claims',()=>{
  const claim=(r,n=2)=>r.claims.find(c=>c.id===ownershipClaims[n].id);
  for(const mutate of [
    r=>{claim(r).topic='partners';},
    r=>{claim(r).corporateProfile.date='2026-04-28';},
    r=>{claim(r).corporateProfile.through='2026-04-29';},
    r=>{claim(r).finding='The exact closing date is 29 April. ARCHIMED owns 100%.';},
    r=>{claim(r,1).jurisdiction=null;},
    r=>{claim(r,1).sourceId=ownershipSources[2].id;},
    r=>{claim(r,3).corporateProfile.date='2026-01-01';},
    r=>{r.sources.find(s=>s.id===ownershipSources[1].id).sha256='1'.repeat(64);},
    r=>{r.claims.push({...claim(r),id:'other-ownership-claim'});r.receipt.parsed++;r.receipt.published++;},
  ]){
    const r=release();mutate(r);
    assert.throws(()=>validateRelease(r),/Invalid Stago Group ownership evidence or source/);
  }
});
