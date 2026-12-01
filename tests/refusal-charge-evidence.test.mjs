import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {refusalChargeEvidence} from '../src/refusal-charge-evidence.ts';

const release=JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url),'utf-8'));
const sourceOf=claim=>release.sources.find(source=>source.id===claim.sourceId);
const refusal=(fei)=>release.claims.find(claim=>claim.grain==='FDA refusal line'&&claim.originalId===fei);
const older=refusal('3003565434'), newer=refusal('3009022753');
const read=claim=>refusalChargeEvidence(claim,sourceOf(claim));

test('read only the four reported numeric FDA IDs, with no text or derived conclusions',()=>{
  const a=read(older), b=read(newer);
  assert.deepEqual(a.mappings,[{id:'2020',code:'LBLG ADVER-2020',section:'502(a), 201(n) and 801(a)(3) Misbranding'}]);
  assert.deepEqual(b.mappings,[
    {id:'118',code:'NOT LISTED-118',section:'502(o), 801(a)(3); MISBRANDING'},
    {id:'508',code:'NO 510(K)-508',section:'801(a)(3); 502(o) Misbranding'},
    {id:'3280',code:'FRNMFGREG-3280',section:'502(o), 801(a)(3); MISBRANDING'}
  ]);
  assert.equal(a.refusalDate,'2012-07-13');
  assert.equal(b.refusalDate,'2026-04-21');
  assert.equal(a.memberDate,'2026-11-05');
  assert.equal(b.memberDate,'2026-11-05');
  assert.equal(a.member,'ACT_SECTION_CHARGES.csv');
  assert.deepEqual(release.claims.filter(read).map(c=>c.id).sort(),[newer.id,older.id].sort());
  assert.equal(b.mappings.some(row=>row.id==='3741'),false);
});

test('same FEI, wrong grain/date/row/jurisdiction, changed archive or wrong URL fail closed',()=>{
  const source=sourceOf(older);
  for (const override of [
    {id:'fda-refusal-line-unverified'},{topic:'products'},{grain:'FDA shipment line'},
    {originalId:newer.originalId},{date:newer.date},{locator:'REFUSAL_ENTRY_2011_2013.csv, data row 97575'},
    {jurisdiction:'FR'},{sourceId:newer.sourceId}
  ]) assert.equal(refusalChargeEvidence({...older,...override},source),undefined);
  for (const override of [
    {sha256:'0'.repeat(64)},{accessMethod:'first-party-record'},
    {url:'https://example.org/charges.zip'},{id:newer.sourceId}
  ]) assert.equal(refusalChargeEvidence(older,{...source,...override}),undefined);
});

test('two genuine FDA archives cannot be swapped across verified refusal observations',()=>{
  const oldArchive=sourceOf(older), newArchive=sourceOf(newer);
  assert.equal(refusalChargeEvidence({...older,sourceId:newArchive.id},newArchive),undefined);
  assert.equal(refusalChargeEvidence({...newer,sourceId:oldArchive.id},oldArchive),undefined);
});
