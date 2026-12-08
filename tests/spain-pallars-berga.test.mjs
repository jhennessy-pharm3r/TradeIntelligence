import test from 'node:test';
import assert from 'node:assert/strict';
import source from '../lanes/es-pallars-berga-20261208/receipt.json' with {type:'json'};
import {berga,pallars,selectPallarsBerga as find} from '../src/organization-procurement/spain-pallars-berga.ts';
import {parseRoute} from '../src/model.ts';
test('exact Pallars REF grain matches signed annex and excludes Berga as a product attribution',()=>{
 assert.deepEqual(pallars.refs.map(r=>[r.ref,r.tests,r.netCents]),source.pallars_ref_rows.map(r=>r.slice(0,3)));
 assert.equal(pallars.refs.reduce((a,r)=>a+r.netCents,0),pallars.netCents);
 assert.ok(pallars.discrepancy.awardAsPrinted<pallars.discrepancy.initiatedAsPrinted);
 const result=find(parseRoute('#/products?q=00662&country=ES'));
 assert.equal(result.pallars,true);assert.equal(result.berga,false);assert.deepEqual(result.refs.map(r=>r.ref),['00662']);
 assert.equal(find(parseRoute('#/products?q=00662&country=TW')),undefined);
});
test('Catalonia case keys, jurisdiction and award versus tender remain distinct',()=>{
 const result=find(parseRoute('#/organization?country=ES'));
 assert.equal(result.pallars&&result.berga,true);
 for(const [caseId,which] of [[pallars.key,'pallars'],[berga.key,'berga']]){
  const r=find(parseRoute('#/organization?country=ES&q='+caseId));assert.equal(r[which],true);assert.notEqual(r.pallars,r.berga);
 }
 assert.equal(berga.grossCents,7793320);assert.equal(berga.tenderGrossCents,7804500);
 assert.equal(berga.award.split('#')[0],source.sources.find(x=>x.file==='berga-award.pdf').url);
 assert.equal(berga.tender.split('#')[0],source.sources.find(x=>x.file==='berga-tender.pdf').url);
});

test('procurement register dates corroborate the contracts without silently resolving conflicting print',()=>{
 assert.equal(pallars.awardRegister,source.reconciled.pallars_award);
 assert.equal(pallars.awardPublished,source.reconciled.pallars_award_published);
 assert.equal(pallars.discrepancy.awardAsPrinted,source.reconciled.pallars_printed_award);
 assert.deepEqual(pallars.extensions.map(({start,end,netCents})=>[start,end,netCents]),
   source.reconciled.pallars_extensions.map(x=>[x.start,x.end,x.net_cents]));
 assert.equal(berga.awarded,source.reconciled.berga_award);
 assert.equal(berga.formalizedLocal,source.reconciled.berga_formalized_local);
 assert.equal(berga.initialYears,source.reconciled.berga_base_years);
 assert.equal(berga.possibleExtensionYears,source.reconciled.berga_optional_years);
 assert.equal(berga.contract.split('#')[0],source.sources.find(x=>x.file==='berga-contract-1.pdf').url);
});
