import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const a=JSON.parse(process.env.FDA_CHARGE_TEST_JSON ??
    readFileSync(new URL('../lanes/g/charge-reference-receipt.json',import.meta.url),'utf8'));

test('exact observed refusal-line identifiers and action-reported charge IDs remain stable',()=>{
  assert.deepEqual(a.verified_observations.map(x=>[x.trade_observation_id,x.reported_asc_ids]),[
    ['fda-refusal-line-ee838b169652dd678ca0',['2020']],
    ['fda-refusal-line-ca5a98fe036e92e7ea23',['118','508','3280']],
  ]);
  assert.deepEqual(a.verified_observations.map(x=>x.csv_physical_line),[97577,50319]);
  assert.ok(a.verified_observations.every(x=>x.csv_physical_line===x.data_record+1));
});

test('both original FDA ZIP dictionaries and exact public glossary texts corroborate numeric matches',()=>{
  assert.equal(a.original_archives.length,2);
  assert.equal(new Set(a.original_archives.map(x=>x.archive_sha256)).size,2);
  assert.equal(new Set(a.original_archives.map(x=>x.dictionary_sha256)).size,1);
  assert.ok(a.original_archives.every(x=>x.dictionary_rows===322&&x.dictionary_bytes===100514));
  assert.equal(a.legacy_public_glossary.parsed_data_records,322);
  assert.deepEqual(a.verified_reference_mappings.map(x=>x.asc_id),['118','508','2020','3280']);
  assert.ok(a.verified_reference_mappings.every(x=>x.statement_sha256===x.legacy_glossary_statement_sha256));
});

test('unknown identifiers and nonnumeric or ambiguous display labels do not resolve',()=>{
  assert.equal(a.numeric_key,'ASC_ID');
  assert.equal(a.aliases_support_lookup,false);
  assert.deepEqual(a.negative_controls.exact_lookup_statuses,{
    FRNMFGREG:'invalid_key','FRNMFGREG-3280':'invalid_key','03280':'invalid_key',
    '999999999':'not_in_verified_dictionary',
  });
  const collision=a.negative_controls.ambiguous_display_label_records;
  assert.deepEqual(collision.map(r=>r.asc_id),['3280','3741']);
  assert.notEqual(collision[0].section,collision[1].section);
  assert.ok(!a.verified_reference_mappings.some(r=>r.asc_id==='3741'));
});

test('dictionary receipt vintage is not a historical interpretation or outcome',()=>{
  assert.ok(a.original_archives.every(
    x=>x.dictionary_zip_member_timestamp_local_unzoned.slice(0,3).join('-')==='2026-11-5'));
  assert.ok(a.verified_reference_mappings.every(x=>x.historical_definition_at_action_date_verified===false));
  assert.equal(a.historical_charge_text_on_refusal_date,null);
  assert.equal(a.action_outcomes,null);
  assert.equal(a.physical_shipments,null);
  assert.equal(a.refusal_rate,null);
});
