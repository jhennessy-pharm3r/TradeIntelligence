import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const r = read('../lanes/d-j-anti-xa-recall-witnesses/receipt.json');
const runtime = read('../lanes/c-g-fda-recall/recall-runtime.json');

test('two original field notices share a manufacturer reference, not an FDA recall count', () => {
  assert.deepEqual(r.noticeWitnesses.map(w => [w.reference, w.documentDate, w.physicalPdfPage]), [
    ['RIS-25-0006', '2025-07-01', 1], ['RIS-25-0006', '2025-07-09', 1]
  ]);
  assert.equal(new Set(r.noticeWitnesses.map(w => w.sha256)).size, 2);
  const us = runtime.records.filter(row => row.eventId === r.us.event);
  assert.equal(us.length, r.us.exactEventRows);
  assert.equal(us.find(row => row.cfresId === r.us.analyzerDetailId).recallNumber, r.us.analyzerRecallNumber);
  assert.deepEqual(r.us.exactNoticeUdiMatches, r.manufacturerNoticeScope.analyzers[0].udisAsFiled);
  assert.deepEqual(r.us.maxNoticeUdiMatches, []);
  for (const original of [...r.noticeWitnesses, r.us, r.ca, r.br]) {
    assert.match(original.sha256, /^[a-f0-9]{64}$/);
    assert.ok(original.bytes > 0);
  }
});

test('one Health Canada model and two Anvisa registrations are not new FDA matches', () => {
  assert.deepEqual(r.ca.refsAsFiled, ['00311US', '00322US', '00674', '58104', '59004']);
  assert.deepEqual(r.br.registrationIdsAsFiled, ['81457600003', '81457600000']);
  assert.equal(r.br.sameActionReferenceVerified, false);
  for (const key of ['addedCanonicalRecords','addedRuntimeRecords','addedFdaEvents','addedShipments']) assert.equal(r.scope[key], 0);
});
