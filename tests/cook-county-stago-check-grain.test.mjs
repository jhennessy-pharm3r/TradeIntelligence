import assert from 'node:assert/strict';
import test from 'node:test';
import history from '../src/organization-procurement/cook-county-stago-history.json' with {type:'json'};
import older from '../src/organization-procurement/cook-county-stago-2014.json' with {type:'json'};

test('Cook County cross-contract evidence counts distinct checks without carrying totals',()=>{
 const {prior,later}=history;
 assert.equal(new Set([older.id,prior.id,later.id]).size,3);
 assert.equal(older.matchingChecks,60);
 assert.equal(prior.matchingChecks,81);
 assert.equal(older.sharedWith2018,6);
 assert.equal(older.matchingChecks+prior.matchingChecks-older.sharedWith2018,older.distinctChecksAcross2014And2018);
 assert.equal(older.distinctChecksAcross2014And2018,135);
 assert.equal(older.checksOutsideTerm,44);
 assert.equal(later.exactInvoiceRows,0);
 for(const scope of [older,prior,later])
  assert.ok(Object.keys(scope).every(field=>!/(amountpaid|totalspend|checkamount)/i.test(field)));
});
