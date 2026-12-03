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


test('readiness selection and export share the hardware register filter cohort and preserve source provenance',()=>{
 const hash='#/products?country=VN&at-hardware-materials-f-ref=%2200801%22';
 const scoped=parseRoute(hash);
 const r=hardwareReadiness(release,scoped,'39430-steel','US','device',hash);
 assert.deepEqual(r.rows.map(x=>x.id),['00801-plastic']);
 assert.equal(r.selected,undefined);
 assert.equal(hardwareReadinessExport(release,scoped,'39430-steel','US','device',hash),null);
 const out=hardwareReadinessExport(release,scoped,'00801-plastic','US','device',hash);
 assert.ok(out.source_register.version&&out.source_register.as_of);
 assert.ok(out.independent_source_context.every(x=>x.receipt_path&&Object.hasOwn(x,'reviewed_on')));
 const search='#/products?at-hardware-materials-search=NO_MATCH_PRIVATE';
 assert.equal(hardwareReadinessExport(release,parseRoute(search),'00801-plastic','US','device',search),null);
 const paging='#/products?at-hardware-materials-page=999';
 assert.equal(hardwareReadiness(release,parseRoute(paging),'00801-plastic','US','device',paging).rows.length,4);
});


test('regulatory family and topic intersect, including all-topic context and immutable receipts',()=>{
 const family=(name,topic='')=>hardwareReadinessExport(release,route,'39430-steel','US',topic,'',name);
 const controlled=family('controlled');
 assert.deepEqual(controlled.research_question,{jurisdiction:'US',topic:null,family:'controlled'});
 assert.deepEqual(controlled.independent_source_context.map(r=>r.id),['us-dea']);
 assert.deepEqual(family('precursors').independent_source_context.map(r=>r.id),['us-dea-listed-chemical-catalogue']);
 assert.deepEqual(family('controlled','device').independent_source_context,[]);
 assert.equal(family('constructor'),null);
 assert.equal(family('controlled').regulatory_assessment,'not-assessed');
 for(const row of family('human').independent_source_context){
  assert.match(row.receipt_url,/^https:\/\/github\.com\/jhennessy-pharm3r\/TradeIntelligence\/blob\/[a-f0-9]{40}\//);
  assert.ok(row.receipt_url.endsWith('/'+row.receipt_path));
  assert.ok(row.next_review&&row.reuse_scope);
 }
 assert.ok(family('human').independent_source_context.length>=2);
});
