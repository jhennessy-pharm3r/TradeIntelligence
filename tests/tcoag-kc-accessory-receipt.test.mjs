import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const receipt = read('../lanes/d-e-tcoag-kc-accessories/receipt.json');
const crosswalk = read('../docs/audits/tcoag-catalogue-editions-crosswalk-2026-12-04.json');
const original = read('../docs/audits/tcoag-catalogue-original-receipt-2026-12-04.json');
const sha256 = /^[a-f0-9]{64}$/;

test('KC accessories reuse separate existing order codes, not regulatory identities', () => {
  assert.deepEqual(receipt.instrumentEvidence.map(e => [e.instrument, e.existingOrderCodeKey, e.publisherPackCount]), [
    ['KC1 Delta', 'Tcoag-publisher-order-code|Z05100', 1000],
    ['KC4 Delta', 'Tcoag-publisher-order-code|Z05111', 2000],
  ]);
  const existing = Object.values(crosswalk).filter(Array.isArray).flat();
  for (const entry of receipt.instrumentEvidence) {
    const match = existing.find(i => i.key === entry.existingOrderCodeKey);
    assert.ok(match);
    assert.equal(match.edges.length, 0);
    assert.equal(match.observations.length, 2);
    assert.match(entry.manufacturerPage.sha256, sha256);
    assert.ok(entry.manufacturerPage.bytes > 0);
  }
  assert.match(receipt.excludedEvidence, /Non-rendered HTML template comments/);
  assert.deepEqual(receipt.scope, {
    uniqueExistingAccessoryCodes: 2, manufacturerListedInstrumentRelationships: 2,
    canonicalRecordsAdded: 0, runtimeRecordsAdded: 0, regulatoryRecordsAdded: 0,
  });
});

test('five exact catalogue files distinguish page and metadata date, reusing existing receipts', () => {
  assert.equal(new Set(receipt.catalogueWitnesses.map(({url}) => url)).size, 5);
  for (const witness of receipt.catalogueWitnesses) {
    const url = new URL(witness.url);
    assert.equal(url.hash, '#page=' + witness.physicalPdfPage);
    assert.equal(witness.physicalPdfPage - witness.printedPage, 2);
    assert.match(witness.metadataDateType, /^PDF (creation|modification) metadata$/);
    if (witness.priorReceiptEdition) {
      const prior = original.sources.find(i => i.edition === witness.priorReceiptEdition);
      url.hash = '';
      assert.equal(url.href, prior.url);
      assert.equal(witness.sha256, undefined);
    } else {
      assert.match(witness.sha256, sha256);
      assert.ok(witness.bytes > 0);
    }
  }
});
