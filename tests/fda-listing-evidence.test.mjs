import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url),'utf8'));
const receipt = read('../lanes/d-fda-listings/receipt.json');
const anchor = read('../lanes/c-fda-identity/registration-identity-receipt.json');
test('only exact admitted ordinary listing and name facts, separate from facility/legal state', () => {
  assert.deepEqual(Object.keys(receipt.scope).sort(), ['establishment_name_as_filed','facility_address_record','fei','product_code','registration_key']);
  const site = anchor.projection.rows.find(row=>row.fei===receipt.scope.fei);
  assert.equal(site.address_type_as_filed,'F');
  assert.equal(site.registration_key,receipt.scope.registration_key);
  assert.equal(site.logical_record_including_header,receipt.scope.facility_address_record);
  assert.equal(anchor.primary.sha256,receipt.sources[0].sha256);
  const c=receipt.coverage;
  assert.deepEqual(c,{facility_listing_links:117,exact_code_joins:117,unresolved_code_joins:0,fda_product_code_rows:129,
    listings_with_multiple_codes:7,listings_with_selected_code:14,other_code_out_of_scope:103,same_code_out_of_scope:2,
    published_listing_records:12,published_proprietary_name_observations:23,distinct_proprietary_name_strings:15});
  assert.equal(c.facility_listing_links, c.other_code_out_of_scope+c.same_code_out_of_scope+c.published_listing_records+c.unresolved_code_joins);
  const names=receipt.listings.flatMap(l=>l.proprietary_names);
  assert.equal(new Set(names.map(n=>n.proprietary_name_id)).size,23);
  assert.equal(new Set(names.map(n=>n.name_as_filed)).size,15);
  assert.equal(new Set(receipt.listings.map(l=>l.listing_id)).size,12);
  assert(!receipt.listings.some(l=>['722158','1011422'].includes(l.listing_id)));
  for(const listing of receipt.listings){
    assert.deepEqual(Object.keys(listing).sort(),['code_record','file_id','listing_id','listing_record','product_code','proprietary_names']);
    assert.equal(listing.product_code,'JPA');
    for(const name of listing.proprietary_names){
      assert.deepEqual(Object.keys(name).sort(), ['name_as_filed','proprietary_name_id','raw_file_id','record']);
      assert.equal(name.raw_file_id,listing.file_id+'.0');
    }
  }
});
