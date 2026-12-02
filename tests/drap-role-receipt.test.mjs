import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const receipt=JSON.parse(readFileSync(new URL('../lanes/b-c-h-j-drap-role/receipt.json',import.meta.url)));

test('three bounded regulator role rows, two sources, no model joins or resolved identities',()=>{
  assert.equal(receipt.verified_external_partners_added,0);
  assert.equal(receipt.admitted_role_rows,3);
  assert.equal(receipt.jurisdiction,'PK');
  assert.deepEqual(receipt.sources.map(s=>[s.meeting,s.meeting_date,s.agenda_item,s.agenda_header_page,s.row_page,s.pages]),
    [[92,'2025-06-30','III(a)',4,6,227],[93,'2025-07-16','III',18,27,209]]);
  assert.deepEqual(receipt.observations.map(x=>[x.meeting,x.page,x.row]),[[92,6,6],[93,27,20],[93,27,21]]);
  assert.equal(new Set(receipt.observations.map(x=>x.id)).size,3);
  for (const source of receipt.sources) {
    assert.equal(new URL(source.url).origin,'https://www.dra.gov.pk');
    assert.match(source.sha256,/^[a-f0-9]{64}$/);
    assert.ok(source.bytes>0);
  }
  for(const row of receipt.observations) {
    assert.deepEqual(Object.keys(row).sort(),[
      'agenda_item','id','importer_label_as_reported','legal_manufacturer_label_as_reported',
      'manufacturing_site_label_as_reported','meeting','meeting_date','page','reported_establishment_key','row',
      'site_city_as_reported','site_country_as_reported',
    ]);
    assert.equal(row.importer_label_as_reported,'M/s Martin Dow Specialties (Pvt) Limited');
    assert.equal(row.reported_establishment_key,'ELI-00160');
    assert.equal(row.legal_manufacturer_label_as_reported,'Diagnostic Stago S.A.S.');
    assert.equal(row.manufacturing_site_label_as_reported,'DIAGNOSTICA STAGO S.A.S.');
    assert.equal(row.site_city_as_reported,'Taverny');
    assert.equal(row.site_country_as_reported,null);
  }
});
