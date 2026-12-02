import json
import os
import tempfile
import unittest
from pathlib import Path

from replay import ESTABLISHMENTS, HASHES, NAME, SAME_AVENUE, SIREN, checksum, combine, read_cache


def fixture():
    # Synthetic parser controls, never source evidence or checked-in raw records.
    docs = {}
    for i, key in enumerate(HASHES):
        rows = [] if key == SIREN else [{
            "siret": key, "est_siege": False, "statut_diffusion_etablissement": "O",
            "libelle_commune": "GENNEVILLIERS" if i < 3 else "TAVERNY",
            "adresse": f"CONTROL {i} {SAME_AVENUE} GENNEVILLIERS" if i < 3 else "CONTROL TAVERNY",
            "date_creation": "2012-01-01", "activite_principale": "10.20A",
            "activite_principale_naf25": "10.20B", "privacy_control": "DO_NOT_SERIALIZE",
        }]
        docs[key] = {"total_results": 1, "page": 1, "total_pages": 1, "results": [{
            "siren": SIREN, "nom_raison_sociale": NAME, "statut_diffusion": "O",
            "nature_juridique": "5710", "date_creation": "1900-01-01",
            "activite_principale": "21.20Z", "activite_principale_naf25": "21.20Y",
            "matching_etablissements": rows,
        }]}
    return docs


def row(docs, key):
    return docs[key]["results"][0]["matching_etablissements"][0]


class ReplayTests(unittest.TestCase):
    def test_distinct_keys_survive_same_avenue_and_projection_excludes_raw(self):
        p = combine(fixture())
        self.assertEqual(p["scope"], {"siren": SIREN, "siretCount": 3, "legalUnitCount": 1})
        self.assertEqual([r["siret"] for r in p["establishments"]], list(ESTABLISHMENTS))
        self.assertEqual(p["registryLabelComparison"]["comparedSirets"], list(ESTABLISHMENTS[:2]))
        serialized = json.dumps(p)
        for no in ("DO_NOT_SERIALIZE", "CONTROL", "1900-01-01", "adresse"):
            self.assertNotIn(no, serialized)
        self.assertEqual(p["classificationVintages"][1]["editionAppliesFrom"], "2027-01-01")

    def test_same_avenue_does_not_permit_duplicate_identifiers_or_identical_labels(self):
        a, b = ESTABLISHMENTS[:2]
        docs = fixture()
        row(docs, b)["siret"] = a
        with self.assertRaisesRegex(ValueError, "Wrong exact SIRET"):
            combine(docs)
        docs = fixture()
        row(docs, b)["adresse"] = row(docs, a)["adresse"]
        with self.assertRaisesRegex(ValueError, "distinct source labels"):
            combine(docs)

    def test_unmatched_key_duplicate_api_row_and_unscoped_extras_refused(self):
        docs = fixture()
        docs[ESTABLISHMENTS[0]]["results"][0]["matching_etablissements"].append(row(docs, ESTABLISHMENTS[1]))
        with self.assertRaisesRegex(ValueError, "one matching"):
            combine(docs)
        docs = fixture()
        docs["00000000000000"] = {}
        with self.assertRaisesRegex(ValueError, "cohort"):
            combine(docs)
        self.assertFalse(checksum("30515140900095", 14))
        self.assertTrue(checksum("30515140900094", 14))

    def test_scope_privacy_and_date_mismatch_fail(self):
        for field, value, message in (
            ("statut_diffusion_etablissement", "P", "publicly diffused"),
            ("est_siege", True, "secondary"),
            ("date_creation", "2050-01-01", "after capture"),
            ("activite_principale_naf25", None, "exact NAF"),
        ):
            with self.subTest(field=field):
                docs = fixture()
                row(docs, ESTABLISHMENTS[0])[field] = value
                with self.assertRaisesRegex(ValueError, message):
                    combine(docs)

    def test_divergent_parent_facts_do_not_join(self):
        docs = fixture()
        docs[ESTABLISHMENTS[2]]["results"][0]["activite_principale_naf25"] = "71.20B"
        with self.assertRaisesRegex(ValueError, "Inconsistent legal-unit"):
            combine(docs)

    def test_changed_original_bytes_rejected_before_parsing(self):
        with tempfile.TemporaryDirectory() as path:
            root = Path(path)
            (root / (SIREN + ".json")).write_text("{}")
            with self.assertRaisesRegex(ValueError, "Unexpected source bytes"):
                read_cache(root)

    @unittest.skipUnless(os.environ.get("SIRENE_TEST_ORIGINAL_DIR"), "four original responses not supplied")
    def test_supplied_originals_reproduce_pinned_receipt(self):
        local = Path(os.environ["SIRENE_TEST_ORIGINAL_DIR"])
        actual = combine(read_cache(local))
        expected = json.loads(Path(__file__).with_name("receipt.json").read_text(encoding="utf-8"))
        self.assertEqual(actual, expected)


if __name__ == "__main__":
    unittest.main()
