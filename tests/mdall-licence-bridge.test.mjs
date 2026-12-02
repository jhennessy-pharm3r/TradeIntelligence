import assert from 'node:assert/strict';
import test from 'node:test';
import {mdallClaims} from '../src/mdall-policy.ts';
import {admittedMdallBridgeId,canonicalMdallReturnHref,canadianLicenceReferenceHref} from '../src/mdall-licence-bridge.ts';
import {parseRoute} from '../src/model.ts';

test('only the exact twelve admitted Products records can bridge to one general reference',()=>{
  assert.equal(mdallClaims.length,12);
  assert.equal(canadianLicenceReferenceHref,'#/regulation?country=CA');
  const reverse=mdallClaims.map(c=>{
    const route=parseRoute('#/products?q=private%20analysis&country=CA&record='+c.id);
    assert.equal(admittedMdallBridgeId(c.mdallScope,route),c.id);
    const back=canonicalMdallReturnHref(c.id);
    assert.equal(back,'#/products?country=CA&record='+c.id);
    for(const diff of [{page:'evidence'},{page:'regulation'},{record:''},{record:c.id+'0'},{jurisdiction:'US'}]){
      assert.equal(admittedMdallBridgeId(c.mdallScope,{...route,...diff}),undefined);
    }
    assert.equal(admittedMdallBridgeId({...c.mdallScope,filedCompanyId:0},route),undefined);
    return back;
  });
  assert.equal(new Set(reverse).size,12);
  for(const id of ['product-ca-mdall-69138-999999','97027/812253','', 'anything?secret=analysis']){
    assert.equal(canonicalMdallReturnHref(id),undefined);
  }
});
