import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const r = read('../lanes/d-j-ar-illia-2021-award/receipt.json');

test('the eight preliminary lines reconcile to one final award', () => {
  assert.equal(r.procurement.tender, '428-1337-LPU20');
  assert.equal(r.procurement.fileAsPrinted, '29024017/GCABA/HQ/20');
  assert.equal(r.procurement.currency, 'ARS');
  assert.equal(r.procurement.supplier, 'MEDICA TEC S.R.L.');
  assert.equal(r.procurement.amountMinor, 133422400);
  assert.equal(r.award.act, '2/HQ/21');
  assert.equal(r.award.operativePage, 142);
  assert.deepEqual(r.preliminary.lines.map(x => x[0]), [1, 2, 3, 4, 5, 6, 7, 8]);
  for (const [, quantity, unitMinor, lineMinor] of r.preliminary.lines) assert.equal(quantity * unitMinor, lineMinor);
  assert.equal(r.preliminary.lines.reduce((n, x) => n + x[3], 0), r.procurement.amountMinor);
  assert.equal(r.scope.awardCount, 1);
});

test('the new evidence cites the existing loan and does not prove fulfillment', () => {
  assert.deepEqual([r.preliminary.actDate, r.preliminary.publicationDate, r.equipment.relatedActDate, r.award.actDate, r.award.publicationDate], ['2021-01-20', '2021-01-26', '2021-02-04', '2021-02-08', '2021-02-19']);
  const baseline = read('../lanes/d-j-ar-buenos-aires-tcoag/receipt.json');
  assert.match(JSON.stringify(baseline), /14\/HQ\/21/);
  assert.match(JSON.stringify(baseline), /428-1337-LPU20/);
  assert.match(JSON.stringify(baseline), /PLUS-15H11414/);
  assert.equal(r.equipment.existingAct, '14/HQ/21');
  assert.equal(r.equipment.existingAnalyzerSerial, 'PLUS-15H11414');
  assert.equal(r.equipment.recitalPrintedIdentifier, '15H11414');
  for (const entry of [r.preliminary, r.award]) {
    assert.match(entry.sha256, /^[a-f0-9]{64}$/);
    assert.equal(new URL(entry.source).hostname, 'documentosboletinoficial.buenosaires.gob.ar');
  }
  assert.notEqual(r.preliminary.sha256, r.award.sha256);
  for (const key of ['runtimeAdmission', 'confirmsOrderIssued', 'confirmsDelivery', 'confirmsPayment', 'confirmsShipment']) assert.equal(r.scope[key], false);
});
