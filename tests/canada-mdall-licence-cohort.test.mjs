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

test('corroborated MDALL identifiers search only the exact Canadian licence-device pair',()=>{
  const devices=q=>selectCanadaLicenceCohort(route(q))?.groups.flatMap(g=>g.licences.flatMap(l=>l.devices));
  const controls=[['N04000',68819,214096,'model'],['7502',92654,597760,'catalogue'],['7014',93112,794716,'catalogue']];
  for(const [q,parent,child,evidence] of controls){
    const rows=devices(q);
    assert.equal(rows.length,1);
    const d=rows[0];
    assert.equal(d.original_licence_no,parent);
    assert.equal(d.device_id,child);
    assert.equal(d.identifier.label,q);
    assert.equal(d.identifier.comparison.kind,evidence);
    assert.equal(new URL(d.identifier.url).searchParams.get('id'),String(child));
  }
  assert.equal(devices('N0400'),undefined);
  assert.equal(devices('05391521421012'),undefined);
  assert.equal(devices('68819/214097')[0].identifier,undefined);
  assert.equal(selectCanadaLicenceCohort(route('N04000','BR')),undefined);
  assert.equal(devices('n04000')[0].identifier.ended,null);
  assert.equal(devices('7502')[0].identifier.ended,'2015-11-03');
  assert.equal(devices('7014')[0].identifier.ended,'2015-11-03');
});
