import assert from 'node:assert/strict';
import {test} from 'node:test';
import {brazilOtherRegister} from '../src/brazil-anvisa-other-register.ts';
import {brazilEquipmentEvidence} from '../src/brazil-anvisa-equipment.ts';
const r={page:'products',jurisdiction:'BR',q:'',record:''};

test('Brazil holder complement keeps 62 exact registrations, 72 source rows and no declared equipment overlap',()=>{
 const view=brazilOtherRegister(r);
 assert.equal(view.registrations.length,62);
 assert.equal(view.sourceRows,72);
 const ids=new Set(view.registrations.map(x=>x.key));
 assert.equal(ids.size,62);
 assert.equal(new Set(view.registrations.map(x=>x.technical)).size,28);
 assert.ok(brazilEquipmentEvidence(r).rows.every(x=>!ids.has(x.registrationNumberAsShown)));
 const allRows=view.registrations.flatMap(x=>x.sourceRows);
 assert.equal(new Set(allRows.map(x=>x.line)).size,72);
 assert.equal(view.registrations.filter(x=>x.sourceRows.length>1).length,10);
});
test('keep both named site-free manufacturer roles and blanks without allowing partial registration or cross-country scope',()=>{
 const double=brazilOtherRegister({...r,q:'81457600001'}).registrations;
 assert.equal(double.length,1);
 assert.deepEqual(double[0].sourceRows.map(x=>[x.line,x.reportedCountry]),[[67703,'BRASIL'],[67704,'IRLANDA']]);
 const blanks=brazilOtherRegister({...r,q:'81457600015'}).registrations[0].sourceRows;
 assert.equal(blanks.length,2);
 assert.equal(blanks[1].legalManufacturer,null);
 assert.equal(blanks[1].reportedCountry,null);
 assert.deepEqual(brazilOtherRegister({...r,q:'81457600076'}).registrations,[]);
 assert.deepEqual(brazilOtherRegister({...r,q:'81457600999'}).registrations,[]);
 for(const wrong of [{jurisdiction:'US'},{jurisdiction:''},{page:'evidence'},{record:'official-record'}]) {
  assert.equal(brazilOtherRegister({...r,...wrong}),undefined);
 }
});
