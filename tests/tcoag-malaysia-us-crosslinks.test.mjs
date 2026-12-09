import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {tcoagReagentLabelRows} from '../src/udi-tcoag-reagent-register.ts';
import {selectMalaysiaTcoagScope,tcoagMalaysiaRouteFromUsLabel} from '../src/my-tcoag-registration-scope.ts';

test('Tcoag cross-country comparison requires exact US DI, record key and model text',()=>{
  const us=parseRoute('#/products?q=T1202&country=US');
  const {identity}=tcoagReagentLabelRows(us)[0];
  const my=tcoagMalaysiaRouteFromUsLabel(us,identity);
  assert.equal(my.jurisdiction,'MY');
  assert.equal(my.q,'T1202');
  const {system,family}=selectMalaysiaTcoagScope(my);
  assert.deepEqual(system.matches.map(x=>[x.code,x.usPrimaryDi]),[['T1202',identity.primaryDi]]);
  assert.equal(family.variants.length,0);
  for(const key of ['primaryDi','publicDeviceRecordKey','versionModelNumber']){
    assert.equal(tcoagMalaysiaRouteFromUsLabel(us,{...identity,[key]:'not the exact source field'}),undefined);
  }
  assert.equal(tcoagMalaysiaRouteFromUsLabel({...us,jurisdiction:'BR'},identity),undefined);
  assert.equal(tcoagMalaysiaRouteFromUsLabel({...us,page:'trade'},identity),undefined);
});
