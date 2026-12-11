import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const json=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));

test('D-Di FDA detail citations do not inherit the label submitter list or change published evidence',()=>{
 const x=json('lanes/j-i-ddi-510k-recall-lineage-reader/runtime.json');
 const first=json('lanes/j-i-ca-us-ddi-antixa-reader/runtime.json')[0].fda[0];
 const later=json('lanes/j-i-ddi-fda-dated-lots-reader/runtime.json');
 assert.equal(first.primaryDiAsPrinted,x.primaryDi);
 assert.equal(later.di,x.primaryDi);
 assert.equal(first.reference,x.reference);
 assert.equal(later.reference,x.reference);
 assert.deepEqual(x.labelDecisionKeys,['K141144','K162227','K964728']);
 assert.deepEqual(x.recallDecisionKeys,{'Z-0205-2026':['K141144','K162227','K964728'],'Z-1585-2026':['K162227']});
 assert.equal(x.historicalDecision.applicantAsFiled,'American Bioproducts Co.');
 assert.equal(x.historicalDecision.date,'1997-06-26');
 const witnesses=json('lanes/d-i-fda-other-510k-reader/runtime.json').decisions;
 assert.ok(witnesses.some(e=>e.kNumber==='K141144'));
 assert.ok(witnesses.some(e=>e.kNumber==='K162227'));
 assert.equal(json('public/data/release.json').claims.length,122);
});
