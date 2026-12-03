import copy
import json
import os
import unittest
from pathlib import Path

import replay

RECEIPT = json.loads((replay.HERE / "receipt.json").read_bytes())


def original_shape():
    totals = {
        "siren":replay.PARENT, "nom_complet":replay.NAME, "statut_diffusion":"O",
        **RECEIPT["legalUnitSourceFields"],
        "nombre_etablissements":13, "nombre_etablissements_ouverts":9,
        "siege":{"siret":replay.PARENT+"00136","date_mise_a_jour_insee":"2025-12-05T18:24:41"}, "matching_etablissements":[],
        "not_allowed":"ignored",
    }
    responses = {replay.PARENT:{"total_results":1,"results":[copy.deepcopy(totals)]}}
    for row in RECEIPT["establishments"]:
        key = row["registrySiret"]
        doc = copy.deepcopy(totals)
        doc["matching_etablissements"] = [{
            "siret":key, "est_siege":row["roleAsReported"] == "registered-seat",
            "libelle_commune":row["registeredMunicipality"], "commune":row["registeredMunicipalityCode"],
            "statut_diffusion_etablissement":"O", "date_creation":row["creationDateField"],
            "date_fermeture":row["closureDateField"], "etat_administratif":row["administrativeStateField"],
            "date_debut_activite":"2001-03-02", "not_allowed":"ignored",
        }]
        responses[key] = {"total_results":1,"results":[doc]}
    return responses


class RegistryReceiptTests(unittest.TestCase):
    def setUp(self):
        self.source = original_shape()
        self.key = replay.PARENT+"00029"
        self.envelope = self.source[self.key]["results"][0]
        self.record = self.envelope["matching_etablissements"][0]

    def test_one_parent_thirteen_keys_not_physical_sites(self):
        x = replay.reconcile(self.source)
        self.assertEqual(x["scope"], RECEIPT["scope"])
        self.assertEqual(x["establishments"], RECEIPT["establishments"])
        self.assertEqual(x["legalUnitSourceFields"], RECEIPT["legalUnitSourceFields"])
        self.assertIsNone(x["establishmentUpdateTimestampFromMatchingRecords"])
        self.assertNotIn("2025-12-05T18:24:41", json.dumps(x))
        self.assertNotIn("not_allowed", json.dumps(x))
        self.assertNotIn("2001-03-02", json.dumps(x))
        self.assertEqual(len(x["establishments"]), 13)

    def test_source_pins_match_exact_numeric_selector_set(self):
        pins = {r["requestKey"]:r for r in RECEIPT["originals"]}
        self.assertEqual(set(pins), set(replay.REQUESTS))
        self.assertEqual(len(RECEIPT["originals"]), len(pins))
        for key, r in pins.items():
            self.assertEqual(r["url"], replay.API+key)
            self.assertRegex(r["sha256"], r"^[0-9a-f]{64}$")

    def test_wrong_nested_key_is_not_rescued_by_parent(self):
        self.record["siret"] = replay.PARENT+"00136"
        with self.assertRaisesRegex(ValueError, "exact SIRET"):
            replay.reconcile(self.source)

    def test_duplicate_row_is_not_silently_deduplicated(self):
        self.envelope["matching_etablissements"].append(copy.deepcopy(self.record))
        with self.assertRaisesRegex(ValueError, "one matching establishment"):
            replay.reconcile(self.source)

    def test_nonpublic_row_is_not_admitted(self):
        self.record["statut_diffusion_etablissement"] = "P"
        with self.assertRaisesRegex(ValueError, "not openly diffused"):
            replay.reconcile(self.source)

    def test_parent_partial_diffusion_fails(self):
        self.envelope["statut_diffusion"] = "P"
        with self.assertRaisesRegex(ValueError, "not openly diffused"):
            replay.reconcile(self.source)

    def test_commercial_prospecting_opposition_does_not_default_or_coerce(self):
        for value in (None, False, 1, "true"):
            with self.subTest(value=value):
                self.envelope["opposition_diffusion_commerciale"] = value
                with self.assertRaisesRegex(ValueError, "opposition absent or changed"):
                    replay.reconcile(self.source)
        del self.envelope["opposition_diffusion_commerciale"]
        with self.assertRaisesRegex(ValueError, "opposition absent or changed"):
            replay.reconcile(self.source)

    def test_parent_timestamp_drift_fails_for_all_three_fields(self):
        for key in ("date_mise_a_jour", "date_mise_a_jour_insee", "date_mise_a_jour_rne"):
            with self.subTest(field=key):
                original = self.envelope[key]
                self.envelope[key] = "2022-11-05T10:20:30"
                with self.assertRaisesRegex(ValueError, "timestamps changed"):
                    replay.reconcile(self.source)
                self.envelope[key] = original + "Z"
                with self.assertRaisesRegex(ValueError, "without timezone"):
                    replay.reconcile(self.source)
                self.envelope[key] = original

    def test_nested_timestamp_is_neither_assumed_nor_silently_admitted(self):
        self.record["date_mise_a_jour_insee"] = self.envelope["date_mise_a_jour_insee"]
        with self.assertRaisesRegex(ValueError, "timestamp in nested establishment"):
            replay.reconcile(self.source)

    def test_mismatched_legal_unit_denominator_fails(self):
        self.envelope["nombre_etablissements"] = 14
        with self.assertRaisesRegex(ValueError, "denominator or seat context changed"):
            replay.reconcile(self.source)

    def test_missing_target_stays_unreconciled(self):
        del self.source[self.key]
        with self.assertRaisesRegex(ValueError, "exact request set"):
            replay.reconcile(self.source)

    def test_closure_date_cannot_precede_creation(self):
        self.record["date_fermeture"] = "1970-01-01"
        with self.assertRaisesRegex(ValueError, "closure before creation"):
            replay.reconcile(self.source)

    def test_not_open_is_not_relabelled_from_role_or_missing_date(self):
        self.record["date_fermeture"] = None
        with self.assertRaisesRegex(ValueError, "expected date-only"):
            replay.reconcile(self.source)

    def test_actual_captures(self):
        paths = os.getenv("SIRENE_DENOMINATOR_ORIGINALS")
        if not paths:
            self.skipTest("No original capture directories supplied")
        for path in paths.split(os.pathsep):
            self.assertEqual(replay.replay(Path(path)), RECEIPT)


if __name__ == "__main__":
    unittest.main()
