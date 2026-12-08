import test from 'node:test';
import assert from 'node:assert/strict';
import {productRegisterCoverage} from '../src/product-register-coverage.ts';
import {canadaEquipmentEvidence} from '../src/canada-mdall-equipment.ts';
import {brazilEquipmentEvidence} from '../src/brazil-anvisa-equipment.ts';
import {tfdaInstrumentEvidence} from '../src/tfda-instrument-evidence.ts';
import {administrativeRegisterView} from '../src/administrative-instrument-register.ts';
import italy from '../lanes/d-j-it-rdm-instruments/runtime.json' with {type:'json'};

const all={page:'products',jurisdiction:'',q:'',record:''};

test('four actual source projections, distinct grains and no summed count',()=>{
 const cards=productRegisterCoverage(all);
 assert.deepEqual(cards.map(x=>[x.jurisdiction,x.reviewed,x.inView]),[['CA',12,12],['BR',12,12],['IT',10,10],['TW',6,6]]);
 assert.equal(new Set(cards.map(c=>c.grain)).size,4);
 assert(cards.every(c=>c.source&&c.dataset&&!('globalTotal' in c)));
 assert.deepEqual(cards.find(c=>c.jurisdiction==='IT').stamps.map(s=>s.label),['Source report date','Original captured (UTC)']);
 assert.deepEqual(cards.find(c=>c.jurisdiction==='TW').stamps.map(s=>s.label),['Archive packaged','Original captured (UTC)']);
});

test('search counts and source drill links reuse the existing exact reader projections',()=>{
 for(const q of ['STA Compact Max','812253','1/2294393','衛署醫器輸字第024009號','024009','STA R MAX3','qqq-nonexistent']){
   const cards=productRegisterCoverage({...all,q});
   for(const c of cards){
     const r=c.target;
     assert.equal(r.q,q);
     assert.equal(r.jurisdiction,c.jurisdiction);
     const n={CA:()=>canadaEquipmentEvidence(r).displayedTotal,BR:()=>brazilEquipmentEvidence(r).rows.length,
       TW:()=>tfdaInstrumentEvidence(r).rows.length,IT:()=>administrativeRegisterView(italy,r).rows.length}[c.jurisdiction]();
     assert.equal(c.inView,n);
   }
 }
 const suffix='024009';
 assert.equal(productRegisterCoverage({...all,q:suffix,jurisdiction:'TW'})[0].inView,0);
 const distinctCanadianRows=productRegisterCoverage({...all,q:'812253',jurisdiction:'CA'});
 assert.deepEqual(distinctCanadianRows.map(c=>c.inView),[2]);
 assert.equal(productRegisterCoverage({...all,q:'1/2294393',jurisdiction:'IT'})[0].inView,1);
});

test('jurisdiction and detail scope cannot accidentally broaden',()=>{
 assert.deepEqual(productRegisterCoverage({...all,jurisdiction:'IT'}).map(x=>x.jurisdiction),['IT']);
 for(const other of [{jurisdiction:'FR'},{jurisdiction:'US'},{record:'some-canonical-finding'},{page:'evidence'},{page:'organization'}])
   assert.deepEqual(productRegisterCoverage({...all,...other}),[]);
});
