import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const read = path => readFileSync(new URL(path, import.meta.url));
const receipt = JSON.parse(read('../lanes/f-us-import-alert-89-16/receipt.json'));
const normal = text => text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');

test('dated FDA alert separates inspection and records provisions', () => {
  assert.equal(receipt.alertNumber, '89-16');
  assert.equal(receipt.publicationDate, '2026-12-07');
  assert.equal(receipt.source.url, 'https://www.accessdata.fda.gov/cms_Ia/importalert_601.html');
  assert.match(receipt.source.sha256, /^[a-f0-9]{64}$/);
  assert.deepEqual(receipt.grounds.map(g => g.provisions), [['501(j)', '801(a)(3)'], ['704(a)(4)', '801(a)(1)', '520(f)']]);
});

test('bounded exact-name comparison reconciles the same pinned roster and six firm headings', () => {
  const screen = receipt.screen, roster = read('../' + screen.rosterPath);
  assert.equal(createHash('sha256').update(roster).digest('hex'), screen.rosterSha256);
  const rows = JSON.parse(roster).observations;
  const names = new Set(rows.map(r => normal(r.nameAsFiled)));
  const redList = new Set(screen.redListFirmHeadings.map(r => normal(r.firmAsFiled)));
  assert.equal(rows.length, screen.rosterObservations);
  assert.equal(names.size, screen.distinctNormalizedFiledNames);
  assert.equal(redList.size, 6);
  assert.deepEqual([...names].filter(n => redList.has(n)).sort(), screen.exactMatches);
  assert.deepEqual(screen.exactMatches, []);
});

test('public reader exposes only the dated factual projection, not firm headings or roster names', () => {
  const publicData = JSON.parse(read('../src/us-device-import-alert.runtime.json'));
  assert.deepEqual(publicData, {
    number: receipt.alertNumber, published: receipt.publicationDate,
    url: receipt.source.url, changed: receipt.grounds[1].description,
    namesChecked: receipt.screen.distinctNormalizedFiledNames,
    firmsListed: receipt.screen.redListFirmHeadings.length, exactMatches: receipt.screen.exactMatches.length,
  });
});
