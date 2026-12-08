import assert from 'node:assert/strict';
import {test} from 'node:test';
import {selectCanadaLicenceCohort} from '../src/canada-mdall-licence-cohort.ts';

const route=(q='',jurisdiction='CA',record='')=>({page:'products',q,jurisdiction,record});
test('Canada source coverage retains three exact company counts, five controls, and ten child records',()=>{
  const x=selectCanadaLicenceCohort(route());
  assert.deepEqual(x.groups.map(g=>g.totalLicences),[40,64,2]);
  assert.deepEqual(x.groups.map(g=>g.licences.length),[0,3,2]);
  const children=x.groups.flatMap(g=>g.licences.flatMap(l=>l.devices));
  assert.equal(children.length,10);
  assert.equal(new Set(children.map(d=>d.original_licence_no+'/'+d.device_id)).size,10);
  for(const d of children){
    assert.match(d.source.sha256,/^[a-f0-9]{64}$/);
    assert.equal(new URL(d.source.url).searchParams.get('id'),String(d.device_id));
  }
});
test('exact child scopes respect country, record mode, and parent id',()=>{
  assert.equal(selectCanadaLicenceCohort(route('13243/165256','US')),undefined);
  assert.equal(selectCanadaLicenceCohort(route('13243/165256','CA','already-selected')),undefined);
  assert.equal(selectCanadaLicenceCohort(route('93112/165256')),undefined);
  assert.equal(selectCanadaLicenceCohort(route('123')),undefined);
  const x=selectCanadaLicenceCohort(route('13243/165256')).groups[0].licences[0];
  assert.equal(x.licence_status,'I');
  assert.equal(x.end_date,null);
  assert.equal(x.devices.length,1);
  assert.equal(x.devices[0].end_date,'2010-11-01');
});
