import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateRelease,parseRoute} from '../src/model.ts';
import {hardwareReadiness,hardwareReadinessExport,missingHardwareInputs} from '../src/hardware-assessment-readiness.ts';
const release=validateRelease(JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url))));
const route=parseRoute('#/products');
test('exact indexed rows and independent context do not establish legal or product association',()=>{
 const r=hardwareReadiness(release,route,'39430-steel','US','device');
 assert.equal(r.rows.length,4);assert.equal(r.selected.cells.ref,'39430');
 assert.equal(r.selected.cells.component,'Ball inside cuvette');
 assert(r.context.length>0);assert(r.context.every(x=>x.jurisdiction==='US'&&x.topic==='device'));
 const out=hardwareReadinessExport(release,route,'39430-steel','US','device');
 assert.equal(out.regulatory_assessment,'not-assessed');assert.equal(out.verified_requirement_link,null);
 assert.equal(out.indexed_observation.grade,null);assert.equal(out.indexed_observation.evidence_jurisdiction,'VN');
 assert.deepEqual(out.missing_inputs,[...missingHardwareInputs]);
 assert.equal(out.independent_source_context.length,r.context.length);
});
test('route constraints and invalid public selections fail closed, no source query or fabricated association',()=>{
 for(const hash of ['#/products?country=US','#/products?q=no-match-zzzz','#/evidence','#/products?record=not-a-product']){
   assert.equal(hardwareReadinessExport(release,parseRoute(hash),'39430-steel','US','device'),null);
 }
 for(const args of [['bogus','US','device'],['39430-steel','XX','device'],['39430-steel','US','fake']]){
   assert.equal(hardwareReadinessExport(release,route,...args),null);
 }
 const empty=hardwareReadinessExport(release,route,'39430-steel','GB','customs');
 assert.equal(empty.regulatory_assessment,'not-assessed');
 assert(empty.independent_source_context.every(x=>x.jurisdiction==='GB'&&x.topic==='customs'));
 const filtered=hardwareReadiness(release,parseRoute('#/products?q=00801'),'39430-steel','US','device');
 assert.equal(filtered.selected,undefined);
});
