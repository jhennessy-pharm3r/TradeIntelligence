import copy
import json
import os
from pathlib import Path
import unittest

import replay

HERE=Path(__file__).resolve().parent


class LedgerTests(unittest.TestCase):
    def test_country_or_address_does_not_connect_to_hazard(self):
        self.assertEqual(replay.scope_status("US","filed_address"),"administrative_only_unassessed")
        self.assertEqual(replay.scope_status("US","mapped_business_address"),"administrative_only_unassessed")
        self.assertEqual(replay.scope_status("DE","mapped_business_address"),"outside_documented_source_geography")
        self.assertEqual(replay.scope_status("DE","mapped_business_address","DE"),"administrative_only_unassessed")
        self.assertEqual(replay.scope_status("IE","inventory_lead"),"unassessed_location")
        self.assertEqual(replay.scope_status(None,"unknown"),"unassessed_location")
        self.assertEqual(replay.scope_status("US","unrecognized"),"unassessed_link")

    def test_name_only_fixture_requires_unresolved_review(self):
        names={"STAGO-027":{"name":"Ordinary Example Inc."}}
        expected={**replay.CATALOGS["ca.json"],"count":1}
        fixture={"fields":["id","name","company","country"],"generated_at":"2026-12-02",
                 "rows":[["public-example","Other business","Ordinary Example, Inc","CA"]],
                 "summary":{"source_rows":1}}
        with self.assertRaisesRegex(ValueError,"name-only lead"):
            replay.token_screen(fixture,expected,names)
        fixture["rows"][0][2]="Ordinary Example Trading Inc"
        result=replay.token_screen(fixture,expected,names)
        self.assertEqual(result["exact_normalized_label_candidate_hits"],0)
        self.assertIn("unassessed",result["status"])
        fixture["rows"][0][-1]="DE"
        with self.assertRaisesRegex(ValueError,"catalogue scope"):
            replay.token_screen(fixture,expected,names)

    def test_counts_and_zero_link_separation(self):
        receipt=json.loads((HERE/"receipt.json").read_bytes())
        self.assertIsNone(receipt["candidate_exposure_values"])
        self.assertEqual(receipt["hazard_queries_run"],0)
        self.assertEqual(receipt["qualified_company_exposure_links"],0)
        self.assertEqual(receipt["new_confirmed_physical_sites"],0)
        self.assertEqual(receipt["new_operating_or_relationship_claims"],0)
        prior=receipt["roster_snapshot"]
        self.assertEqual(sum(prior["prior_dispositions"].values()),prior["candidate_rows"])
        self.assertEqual(len(set(prior["candidate_ids"])),41)
        self.assertEqual(prior["inventory_countries"],20)
        ca,ie=receipt["administrative_catalogue_screens"]
        self.assertEqual([ca["pinned_catalogue_rows_screened"],ie["pinned_catalogue_rows_screened"]],[7715,6708])
        self.assertEqual(ie["discovery_candidates_tested"],["STAGO-007","STAGO-009"])
        self.assertEqual(ie["distinct_normalized_labels_tested"],1)
        self.assertEqual(len(receipt["hazard_context_source_metadata"]),4)
        self.assertEqual(len(receipt["no_link_controls"]),8)

    def test_receipt_has_no_location_values_contacts_or_imported_source_rows(self):
        text=(HERE/"receipt.json").read_text()
        for forbidden in ("latitude","longitude","geojson","coordinates_as","parcel_number",
                          "source_records","reported_operator","exposure_score","488839.640","5764645.735"):
            self.assertNotIn(forbidden,text.lower())
        self.assertNotIn("contact_email",text)

    @unittest.skipUnless(os.getenv("FACILITYTEST_METADATA_ORIGINALS"),"pinned Git byte inputs not bundled")
    def test_all_pinned_originals_and_hash_fence(self):
        d=Path(os.environ["FACILITYTEST_METADATA_ORIGINALS"])
        pins=json.loads((HERE/"source-pins.json").read_bytes())
        self.assertEqual(replay.project(d,pins),json.loads((HERE/"receipt.json").read_bytes()))
        altered=copy.deepcopy(pins)
        altered["roster.json"]["sha256"]="0"*64
        with self.assertRaisesRegex(ValueError,"Changed pinned metadata: roster"):
            replay.project(d,altered)


if __name__=="__main__":
    unittest.main()
