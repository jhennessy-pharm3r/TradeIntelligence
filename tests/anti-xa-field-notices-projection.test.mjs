import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const r = read('../lanes/d-j-anti-xa-recall-witnesses/receipt.json');
const data = read('../src/anti-xa-field-notices.runtime.json');

test('reader reuses a reviewed notice projection without admitting a different event or the pending Brazil link', () => {
  assert.equal(data.manufacturerAction,r.manufacturerFieldNoticeReference);
  assert.equal(data.fdaEvent,r.us.event);
  assert.deepEqual(data.notices.map(n=>[n.documentDate,n.url]),r.noticeWitnesses.map(n=>[n.documentDate,n.url]));
  assert.deepEqual(data.satelliteUdisInFdaRow,r.us.exactNoticeUdiMatches);
  assert.deepEqual(data.satelliteMaxUdisNotInFdaEvent,r.manufacturerNoticeScope.analyzers[1].udisAsFiled);
  assert.deepEqual(r.us.maxNoticeUdiMatches,[]);
  assert.equal(r.br.sameActionReferenceVerified,false);
  assert.ok(data.notices.every(n=>n.url!==r.br.url));
});
