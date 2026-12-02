import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {parseRoute,selectClaims,validateRelease} from '../src/model.ts';
import {canadaCorporateMode,canadaCorporatePublisher,canadaCorporateRows} from '../src/stago-canada-organization.ts';

const load=path=>readFileSync(new URL(path,import.meta.url));
const bytes=load('../lanes/b-h-i-stago-canada/receipt.json');
const receipt=JSON.parse(bytes);
const release=validateRelease(JSON.parse(load('../public/data/release.json')));
const route=parseRoute('#/organization?country=CA');

test('Canada Organization shows the exact three first-party observations, not a legal date sequence',()=>{
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'a0dbd6a11f9b7a972a1db5a5540f263a8ebf018403c35fd27697dc2d9fb79b12');
  assert.equal(canadaCorporatePublisher,receipt.publisher);
  const rows=canadaCorporateRows(route);
  assert.deepEqual(rows.map(row=>[row.id,row.dateLabel,row.date]),[
    ['establishment','Year reported by Stago','2008'],['affiliate','Statement date','2016-07-04'],
    ['subsidiary','Retrieved on (UTC)','2026-12-02'],
  ]);
  assert.deepEqual(rows.map(row=>[row.subject,row.otherParty,row.statement,row.source]),receipt.observations.map(obs=>[
    obs.subjectAsPrinted,obs.otherPartyAsPrinted,obs.observation,receipt.sources.find(source=>source.source===obs.source),
  ]));
  assert.ok(!release.sources.some(row=>rows.some(item=>item.source.url===row.url)));
});

test('Canada Organization matches literal row fields only, outside canonical, map, partner, product and export scope',()=>{
  const ids=q=>canadaCorporateRows({...route,q}).map(r=>r.id);
  assert.deepEqual(ids('  STAGO CANADA '),['establishment','affiliate','subsidiary']);
  assert.deepEqual(ids('2008'),['establishment']);
  assert.deepEqual(ids('2016-07-04'),['affiliate']);
  assert.deepEqual(ids('2026-12-02'),['subsidiary']);
  assert.deepEqual(ids('Diagnostica Stago, S.A.S.'),['affiliate','subsidiary']);
  assert.deepEqual(ids('subsidiary'),['subsidiary']);
  for(const q of ['incorporation','equity','shipment','physical site','2245451','97027','03607450589894','STA-R'])assert.deepEqual(ids(q),[],q);
  for(const wrong of [{jurisdiction:'FR'},{jurisdiction:'GB'},{jurisdiction:'US'},{jurisdiction:'PK'},
    {page:'products'},{page:'trade'},{page:'overview'},{page:'partners'},{page:'evidence'},{page:'regulation'},{record:'org-hemosonics'}]){
    assert.equal(canadaCorporateMode({...route,...wrong}),'none');
    assert.deepEqual(canadaCorporateRows({...route,...wrong}),[]);
  }
  assert.equal(canadaCorporateMode({...route,jurisdiction:''}),'entry');
  assert.deepEqual(canadaCorporateRows({...route,jurisdiction:''}),[]);
  const scope={...route,q:'2016-07-04',page:'evidence'};
  assert.deepEqual(selectClaims(release,scope),[]);
  assert.deepEqual(evidenceExportRows(release,scope),[]);
});
