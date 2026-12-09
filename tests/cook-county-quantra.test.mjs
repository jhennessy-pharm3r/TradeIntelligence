import test from 'node:test';
import assert from 'node:assert/strict';
import evidence from '../src/organization-procurement/cook-county-quantra.json' with {type:'json'};

test('Cook County keeps one exact equipment payment separate from an approval ceiling and all unlinked checks',()=>{
  const {contractId,approval,equipmentPayment:p}=evidence;
  assert.equal(contractId,'H25-76-002');
  assert.deepEqual([approval.date,approval.ceilingUsd,approval.proposedAnalyzers],['2025-01-24',229000,2]);
  assert.deepEqual([p.date,p.amountUsd,p.invoice,p.check,p.purchaseOrder],['2025-10-07',79000,'4771','2166750','77000162402']);
  assert.notEqual(approval.supplierAsNamed,p.payeeAsNamed);
  const invoice=new URL(p.invoiceRegisterUrl),check=new URL(p.checkRegisterUrl);
  assert.equal(invoice.searchParams.get('contract_number'),contractId);
  assert.equal(invoice.searchParams.get('check_number'),p.check);
  assert.equal(check.searchParams.get('check_number'),p.check);
  assert.ok(!JSON.stringify(evidence).includes('2198305'));
});
