import json
from datetime import date
from pathlib import Path
import re
import unittest
from urllib.parse import urlparse

import build

RELEASE = Path(__file__).with_name("release.json")
PAYLOAD = json.loads(RELEASE.read_text())
TABLES = PAYLOAD["tables"]


class ReleaseTests(unittest.TestCase):
    def test_counts_and_keys(self):
        self.assertEqual(PAYLOAD["table_counts"], {key: len(rows) for key, rows in TABLES.items()})
        ids = [row["id"] for rows in TABLES.values() for row in rows]
        self.assertEqual(len(ids), len(set(ids)))
        run, = TABLES["ingestion_runs"]
        self.assertEqual(run["source_downloaded"] + run["source_indexed_only"] + run["source_rejected"],
                         run["input_count"])
        self.assertEqual(run["catalogue_accepted"] + run["catalogue_deduped"] + run["catalogue_rejected"],
                         run["catalogue_occurrences"])

    def test_source_eligibility_and_evidence_edges(self):
        tables = {key: {row["id"]: row for row in rows} for key, rows in TABLES.items()}
        all_ids = {row["id"] for rows in TABLES.values() for row in rows}
        for row in TABLES["source_documents"]:
            self.assertTrue(row["public"])
            self.assertEqual(row["rights_status"], "link_and_factual_summary_only")
            self.assertEqual(urlparse(row["url"]).scheme, "https")
            if row["access_method"] == "original_bytes_verified":
                self.assertRegex(row["sha256"], r"^[0-9a-f]{64}$")
                self.assertGreater(row["bytes_downloaded"], 0)
            else:
                self.assertIsNone(row["sha256"])
                self.assertIsNone(row["bytes_downloaded"])
        for row in TABLES["evidence_claims"]:
            self.assertIn(row["subject_id"], all_ids)
            self.assertIn(row["document_id"], tables["source_documents"])
        for table, rows in TABLES.items():
            for row in rows:
                for field, target in (("family_id", "product_families"), ("product_id", "products"),
                                      ("variant_id", "product_variants"), ("evidence_id", "evidence_claims"),
                                      ("component_id", "product_components"), ("material_id", "materials")):
                    if row.get(field) is not None:
                        self.assertIn(row[field], tables[target], f"{table}: {row['id']} {field}")

    def test_catalogue_parser_and_model_are_not_identifiers(self):
        self.assertEqual(build.catalogue_refs(["  00801   STA-Maxi Reducer\n008010  not same",
                                               " 00801  same reference on second page"], ["00801"]),
                         {"00801": [(1, "  00801   STA-Maxi Reducer"), (2, " 00801  same reference on second page")]})
        catalogue = [row for row in TABLES["product_variants"] if row["scope"] == "catalogue_observation"]
        self.assertEqual(len({(row["document_id"], row["ref"]) for row in catalogue}), len(catalogue))
        self.assertEqual(sum(r["ref"] == "00801" for r in catalogue), 3)
        self.assertTrue(all(isinstance(row["ref"], str) and re.fullmatch(r"[0-9]{5}", row["ref"]) for row in catalogue))
        model, = [row for row in TABLES["product_variants"] if row["scope"] == "udi_device_model"]
        self.assertIsNone(model["ref"])
        self.assertEqual(model["model"], "58990")

    def test_premarket_and_udi_do_not_crosswalk_without_evidence(self):
        rows = TABLES["product_registrations"]
        for row in rows:
            if row["record_type"] == "510k_clearance":
                self.assertIsNone(row["variant_id"])
        udi, = [r for r in rows if r["record_type"] == "udi_di"]
        self.assertEqual(udi["identifier"], "03607450589900")
        self.assertNotIn("premarket_submission_number", udi)
        self.assertNotIn("trade_observations", TABLES)
        self.assertNotIn("regulatory_assessments", TABLES)

    def test_declarations_not_translated_into_us_authorization(self):
        rows = [r for r in TABLES["product_registrations"] if r["market"] == "VN"]
        expected = {"632785": "00801", "651213": "58832", "651212": "58833"}
        self.assertEqual(len(rows), 3)
        for row in rows:
            self.assertEqual(row["record_type"], "published_device_declaration")
            self.assertTrue(row["variant_id"].endswith(":" + expected[row["identifier"]]))
            self.assertLessEqual(date.fromisoformat(row["declaration_date"]), date.fromisoformat(row["publication_date"]))
        self.assertIn("not evidence for REF 58832", next(r["scope"] for r in TABLES["source_coverage"]
                                                       if r["id"] == "coverage:de:ifu"))

    def test_generic_material_only_and_no_personal_data_fields(self):
        materials = TABLES["materials"]
        self.assertEqual(len(materials), 1)
        self.assertEqual(materials[0]["identifiers"], [])
        for row in TABLES["product_material_evidence"]:
            self.assertIsNone(row["specification"])
            self.assertEqual(row["relationship"], "component_material")
        self.assertNotRegex(RELEASE.read_text(), r"(?i)@(gmail|medigroupasia)\.|passport_number|contact_phone")


if __name__ == "__main__":
    unittest.main()
